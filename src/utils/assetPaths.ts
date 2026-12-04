const DEFAULT_BASE = '/ceroc-christmas-tree-game/';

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
    trimmed === '/Transparent.png' ||
    trimmed === 'Transparent.png' ||
    trimmed === '/ceroc-badge.svg' ||
    trimmed === 'ceroc-badge.svg'
  ) {
    return DEFAULT_BADGE_LOGO_URL;
  }

  const unprefixedPrefix = '/src/assets/images/';
  const prefixedPrefix = `${base}src/assets/images/`;

  if (trimmed.startsWith(unprefixedPrefix)) {
    const filename = trimmed.slice(unprefixedPrefix.length);
    return bundledImagesByFilename?.[filename] ?? `${base}src/assets/images/${filename}`;
  }

  if (trimmed.startsWith(prefixedPrefix)) {
    const filename = trimmed.slice(prefixedPrefix.length);
    return bundledImagesByFilename?.[filename] ?? trimmed;
  }

  return trimmed;
}
