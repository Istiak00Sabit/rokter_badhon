import { auth } from '../firebase';

const MAX_DIMENSION = 1280;
const MAX_INPUT_BYTES = 12 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface UploadImageResult {
  ok: boolean;
  url?: string;
  error?: string;
  needsSetup?: boolean;
}

export async function checkUploadServiceStatus(): Promise<{
  configured: boolean;
  provider: 'cloudinary' | 'imgbb' | 'none';
}> {
  try {
    const resp = await fetch('/api/upload/status');
    if (!resp.ok) return { configured: false, provider: 'none' };
    return (await resp.json()) as {
      configured: boolean;
      provider: 'cloudinary' | 'imgbb' | 'none';
    };
  } catch {
    return { configured: false, provider: 'none' };
  }
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, or WebP images are supported.');
  }
  if (file.size === 0 || file.size > MAX_INPUT_BYTES) {
    throw new Error('Please choose an image smaller than 12 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser could not compress the selected image.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const preferWebp = canvas.toDataURL('image/webp', 0.82);
    if (preferWebp.startsWith('data:image/webp;base64,')) {
      return preferWebp;
    }
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadImageFile(file: File): Promise<UploadImageResult> {
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, error: 'Please sign in with your live account before uploading photos.' };
  }

  let dataUrl: string;
  try {
    dataUrl = await compressImageToDataUrl(file);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid image.' };
  }

  try {
    const idToken = await user.getIdToken();
    const resp = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ dataUrl }),
    });
    const json = (await resp.json()) as {
      url?: string;
      error?: string;
      needsSetup?: boolean;
    };
    if (!resp.ok || !json.url) {
      return {
        ok: false,
        needsSetup: json.needsSetup === true,
        error: json.error || 'Upload failed.',
      };
    }
    return { ok: true, url: json.url };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not reach upload server.',
    };
  }
}
