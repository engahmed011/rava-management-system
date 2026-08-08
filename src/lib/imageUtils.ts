/**
 * Utility to compress image files or base64 Data URLs using HTML Canvas
 * Prevents Firestore document size limit errors (1MB max per document)
 */
export async function compressImage(
  input: File | string,
  maxWidth = 320,
  maxHeight = 320,
  quality = 0.65
): Promise<string> {
  return new Promise((resolve, reject) => {
    let src = '';
    if (typeof input === 'string') {
      src = input;
    } else {
      src = URL.createObjectURL(input);
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      if (typeof input !== 'string') {
        URL.revokeObjectURL(src);
      }

      let width = img.width;
      let height = img.height;

      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(typeof input === 'string' && input.length < 50000 ? input : '');
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      try {
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      } catch (e) {
        // Fallback to simpler compressed webp or original if small
        resolve(typeof input === 'string' && input.length < 50000 ? input : '');
      }
    };

    img.onerror = () => {
      if (typeof input !== 'string') {
        URL.revokeObjectURL(src);
      }
      resolve(typeof input === 'string' && input.length < 50000 ? input : '');
    };

    img.src = src;
  });
}

/**
 * Synchronous / fast base64 image trimmer/compressor
 * Truncates huge base64 strings if they are too large for Firestore
 */
export function sanitizeDeviceImage(imageUrl?: string): string {
  if (!imageUrl) return '';
  // If it's a URL or small base64 (< 60KB), keep it
  if (!imageUrl.startsWith('data:image/') || imageUrl.length < 60000) {
    return imageUrl;
  }
  // If it's a giant base64 (>60KB) and we can't async compress synchronously, return empty or default
  return '';
}
