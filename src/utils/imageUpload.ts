export function readImageFileAsDataUrl(
  file: File,
  options: { maxDimension?: number; preserveTransparency?: boolean } = {},
): Promise<string> {
  const { maxDimension = 900, preserveTransparency = false } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Selected file was empty.'));
        return;
      }

      if (file.type === 'image/svg+xml' || preserveTransparency) {
        if (file.type === 'image/svg+xml') {
          resolve(rawDataUrl);
          return;
        }
      }

      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = preserveTransparency ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, 0.86));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
