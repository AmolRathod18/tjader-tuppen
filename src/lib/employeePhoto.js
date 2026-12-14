export const PROFILE_PHOTO_BUCKET = 'employee-profile-photos';
export const MAX_PHOTO_INPUT = 10 * 1024 * 1024;
export const MAX_PHOTO_OUTPUT = 512 * 1024;
export const PROFILE_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function photoPath(employeeId) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(employeeId || '')) return null;
  return `${employeeId.toLowerCase()}/avatar.jpg`;
}

export function isSupportedPhoto(file) {
  return Boolean(file?.size > 0 && file.size <= MAX_PHOTO_INPUT && PROFILE_PHOTO_TYPES.includes(file.type));
}

export async function normalizePhoto(file) {
  if (!isSupportedPhoto(file)) throw new Error('invalid_photo');
  const bitmap = await createImageBitmap(file);
  try {
    if (!bitmap.width || !bitmap.height) throw new Error('invalid_photo');
    const scale = Math.min(1, 384 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('invalid_photo');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.86));
    if (!blob || blob.type !== 'image/jpeg' || blob.size > MAX_PHOTO_OUTPUT) throw new Error('invalid_photo');
    return blob;
  } finally {
    bitmap.close();
  }
}
