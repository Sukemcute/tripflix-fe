const MAX_ENCODED_LENGTH = 88_000;
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
export const EMAIL_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';

export async function prepareEmailImage(file: File): Promise<string> {
  if (!EMAIL_IMAGE_ACCEPT.split(',').includes(file.type) || !file.size || file.size > MAX_SOURCE_BYTES) {
    throw new Error('Invalid image file');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Image conversion is unavailable');
    for (const maxEdge of [1000, 750, 550, 400]) {
      const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.fillStyle = '#FFFFFF';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const encoded = canvas.toDataURL('image/jpeg', 0.72).split(',')[1];
      if (encoded && encoded.length <= MAX_ENCODED_LENGTH) return encoded;
    }
    throw new Error('Image exceeds the email limit');
  } finally {
    bitmap.close();
  }
}
