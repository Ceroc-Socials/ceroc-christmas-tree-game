export const DEFAULT_MAX_IMAGE_DIMENSION = 800;
export const DEFAULT_JPEG_QUALITY = 0.82;
export const TARGET_MAX_IMAGE_BYTES = 90 * 1024;

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) return 0;
  const base64 = dataUrl.slice(commaIndex + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function renderScaledCanvas(
  img: HTMLImageElement,
  maxDimension: number,
  outputType: 'image/jpeg' | 'image/png',
  quality: number,
): string {
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not process the selected image.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL(outputType, quality);
}

export function readImageFileAsDataUrl(
  file: File,
  options: {
    maxDimension?: number;
    quality?: number;
    maxBytes?: number;
    preserveTransparency?: boolean;
  } = {},
): Promise<string> {
  const {
    maxDimension = DEFAULT_MAX_IMAGE_DIMENSION,
    quality = DEFAULT_JPEG_QUALITY,
    maxBytes = TARGET_MAX_IMAGE_BYTES,
    preserveTransparency = false,
  } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Selected file was empty.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          const outputType = preserveTransparency ? 'image/png' : 'image/jpeg';
          let resultUrl = renderScaledCanvas(img, maxDimension, outputType, quality);

          if (!preserveTransparency && maxBytes > 0) {
            const qualitySteps = [0.74, 0.66, 0.58];
            for (const nextQuality of qualitySteps) {
              if (estimateDataUrlBytes(resultUrl) <= maxBytes) break;
              resultUrl = renderScaledCanvas(img, maxDimension, 'image/jpeg', nextQuality);
            }
            if (estimateDataUrlBytes(resultUrl) > maxBytes && maxDimension > 600) {
              resultUrl = renderScaledCanvas(img, 600, 'image/jpeg', 0.68);
            }
          }

          resolve(resultUrl);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Could not process image.'));
        }
      };
      img.onerror = () => reject(new Error('Unsupported or unreadable image file.'));
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
