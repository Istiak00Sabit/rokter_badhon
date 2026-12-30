import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envFilePath = path.resolve(__dirname, '.env');
if (fs.existsSync(envFilePath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envFilePath);
}

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Load Firebase public web config once for verifying Firebase ID tokens on /api/upload.
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
  apiKey?: string;
  projectId?: string;
};

const ALLOWED_IMAGE_MIME = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const MAX_DECODED_BYTES = 4 * 1024 * 1024; // 4 MB cap after client compression

function getUploadProvider(): 'cloudinary' | 'imgbb' | 'none' {
  if (process.env.IMGBB_API_KEY?.trim()) return 'imgbb';
  if (process.env.CLOUDINARY_CLOUD_NAME?.trim() && process.env.CLOUDINARY_UPLOAD_PRESET?.trim()) {
    return 'cloudinary';
  }
  return 'none';
}

async function verifyFirebaseIdToken(authHeader: string | undefined): Promise<{ uid: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096 || !firebaseConfig.apiKey) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as { users?: Array<{ localId?: string }> };
    const uid = data.users?.[0]?.localId;
    return uid ? { uid } : null;
  } catch {
    return null;
  }
}

async function uploadToImgbb(base64Payload: string, safeName: string): Promise<string> {
  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('IMGBB_API_KEY is not configured');
  }
  const body = new URLSearchParams();
  body.set('image', base64Payload);
  body.set('name', safeName);

  const resp = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const json = (await resp.json()) as {
    success?: boolean;
    data?: { url?: string; display_url?: string };
    error?: { message?: string };
  };
  if (!resp.ok || !json.success) {
    throw new Error(json.error?.message || 'Image hosting upload failed.');
  }
  const url = json.data?.display_url || json.data?.url || '';
  if (!url.startsWith('https://')) {
    throw new Error('Image host did not return a valid HTTPS URL.');
  }
  return url;
}

async function uploadToCloudinary(dataUrl: string, safeName: string): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();
  if (!cloudName || !uploadPreset) {
    throw new Error('Cloudinary env vars are not configured');
  }
  const body = new URLSearchParams();
  body.set('file', dataUrl);
  body.set('upload_preset', uploadPreset);
  body.set('folder', 'rokter_badhon');
  body.set('public_id', safeName);

  const resp = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
  );
  const json = (await resp.json()) as {
    secure_url?: string;
    error?: { message?: string };
  };
  if (!resp.ok || !json.secure_url?.startsWith('https://')) {
    throw new Error(json.error?.message || 'Cloudinary upload failed.');
  }
  return json.secure_url;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/upload/status', (_req: Request, res: Response) => {
    const provider = getUploadProvider();
    res.json({
      configured: provider !== 'none',
      provider,
    });
  });

  app.post('/api/upload', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseIdToken(req.headers.authorization);
    if (!caller) {
      res.status(401).json({ error: 'Authentication required to upload images.' });
      return;
    }

    const provider = getUploadProvider();
    if (provider === 'none') {
      res.status(503).json({
        needsSetup: true,
        error:
          'Auto image upload needs an ImgBB or Cloudinary key in server environment variables (IMGBB_API_KEY or CLOUDINARY_CLOUD_NAME + CLOUDINARY_UPLOAD_PRESET).',
      });
      return;
    }

    const rawDataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
    const match = rawDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are supported.' });
      return;
    }

    const mimeType = match[1];
    const base64Payload = match[2];
    if (!ALLOWED_IMAGE_MIME.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported image format.' });
      return;
    }

    const byteLength = Buffer.byteLength(base64Payload, 'base64');
    if (byteLength === 0 || byteLength > MAX_DECODED_BYTES) {
      res.status(413).json({ error: 'Image must be between 1 byte and 4 MB after compression.' });
      return;
    }

    const safeName = `rb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    try {
      const url =
        provider === 'imgbb'
          ? await uploadToImgbb(base64Payload, safeName)
          : await uploadToCloudinary(rawDataUrl, safeName);
      res.json({ url, provider });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed.';
      res.status(502).json({ error: message });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '7d', index: false }));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR disabled in preview environment */',
          )
          .replace(
            'setupForwardConsoleHandler(transport, forwardConsole);',
            '/* Console forwarding disabled without HMR */',
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;',
          );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rokter Badhon server listening on http://0.0.0.0:${PORT} (upload=${getUploadProvider()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
