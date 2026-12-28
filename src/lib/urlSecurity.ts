/**
 * Validates image URLs before rendering them in <img> elements.
 * Allows HTTPS URLs (max 2048 chars) and same-origin relative asset paths
 * (starting with a single '/'), while rejecting javascript:, data:, http:,
 * protocol-relative '//', and malformed URLs.
 */
export function sanitizeImageUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  // Allow bundled Vite asset paths served from the same origin (e.g. /assets/...)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
