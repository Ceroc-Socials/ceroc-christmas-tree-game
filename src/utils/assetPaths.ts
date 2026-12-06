const DEFAULT_BASE = '/ceroc-christmas-tree-game/';

const SAFE_RASTER_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function getBaseUrl(): string {
  const metaEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: { BASE_URL?: string } }).env
      : undefined;
  const rawBase =
    metaEnv && typeof metaEnv.BASE_URL === 'string' && metaEnv.BASE_URL.trim()
      ? metaEnv.BASE_URL
      : DEFAULT_BASE;
  return rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
}

export const DEFAULT_BADGE_LOGO_URL = `${getBaseUrl()}ceroc-logo.png`;

/**
 * Formats generic labels like "Tree 1" into festive display titles ("Festive Tree #1")
 * while keeping internal IDs and custom host labels untouched.
 */
export function formatFestiveTreeLabel(label: string): string {
  const clean = sanitizePlainText(label);
  const match = /^tree\s+(\d+)$/i.exec(clean);
  if (match) {
    return `Festive Tree #${match[1]}`;
  }
  return clean || 'Festive Tree';
}

/**
 * Strips invisible ASCII control characters while preserving normal printable text.
 */
export function sanitizePlainText(value: string): string {
  // Remove C0 control chars (except normal space) and DEL
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Allows only safe raster image data URLs, same-origin root-relative paths
 * (not protocol-relative `//`), or valid external `https:` URLs.
 */
export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;

  // Reject whitespace/control chars inside URL
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  if (SAFE_RASTER_DATA_URL_RE.test(trimmed)) {
    return true;
  }

  // Same-origin relative path (never protocol-relative `//...`)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }

  // Strictly enforce https: for external URLs
  if (/^https:/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }

  return false;
}

export function validateCustomImageUrl(url: string): {
  valid: boolean;
  sanitized: string;
  error?: string;
} {
  const trimmed = url.trim();
  if (!trimmed) {
    return { valid: true, sanitized: '' };
  }

  if (
    trimmed === '/ceroc-logo.png' ||
    trimmed === 'ceroc-logo.png' ||
    trimmed === './ceroc-logo.png'
  ) {
    return { valid: true, sanitized: DEFAULT_BADGE_LOGO_URL };
  }

  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith(`${getBaseUrl()}src/assets/images/`)) {
    return { valid: true, sanitized: trimmed };
  }

  if (SAFE_RASTER_DATA_URL_RE.test(trimmed)) {
    return { valid: true, sanitized: trimmed };
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { valid: true, sanitized: trimmed };
  }

  if (/^https:/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' && Boolean(parsed.hostname)) {
        return { valid: true, sanitized: parsed.toString() };
      }
    } catch {
      // fall through to validation error
    }
  }

  return {
    valid: false,
    sanitized: '',
    error: 'Custom image URLs must use a valid https:// address.',
  };
}

export function normalizeAssetPath(
  url: string,
  bundledImagesByFilename?: Record<string, string>,
): string {
  const trimmed = url.trim();
  if (!trimmed) return '';

  const base = getBaseUrl();

  if (
    trimmed === '/ceroc-logo.png' ||
    trimmed === 'ceroc-logo.png' ||
    trimmed === './ceroc-logo.png'
  ) {
    return DEFAULT_BADGE_LOGO_URL;
  }

  const unprefixedPrefix = '/src/assets/images/';
  const prefixedPrefix = `${base}src/assets/images/`;

  if (trimmed.startsWith(unprefixedPrefix)) {
    const filename = trimmed.slice(unprefixedPrefix.length);
    if (!filename || filename.includes('..') || /[\u0000-\u001F\u007F]/.test(filename)) {
      return '';
    }
    return bundledImagesByFilename?.[filename] ?? `${base}src/assets/images/${filename}`;
  }

  if (trimmed.startsWith(prefixedPrefix)) {
    const filename = trimmed.slice(prefixedPrefix.length);
    if (!filename || filename.includes('..') || /[\u0000-\u001F\u007F]/.test(filename)) {
      return '';
    }
    return bundledImagesByFilename?.[filename] ?? trimmed;
  }

  return isSafeImageUrl(trimmed) ? trimmed : '';
}
