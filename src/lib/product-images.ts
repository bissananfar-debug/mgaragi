export async function prepareProductImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('JPG, PNG ou WebP uniquement · صور JPG أو PNG أو WebP فقط');
  if (file.size > 10 * 1024 * 1024) throw new Error('Image trop volumineuse (10 Mo) · الصورة أكبر من 10 ميغا');
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * ratio)); canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const ctx = canvas.getContext('2d'); if (!ctx) { bitmap.close(); throw new Error('Image indisponible'); }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  let image = canvas.toDataURL('image/jpeg', .78);
  if (image.length > 550000) image = canvas.toDataURL('image/jpeg', .45);
  if (image.length > 550000) throw new Error('Choisissez une image plus simple · اختار صورة أصغر');
  return image;
}