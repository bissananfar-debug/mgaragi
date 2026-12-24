// Address of the small copy of a catalogue photo. Photos stored as "...-f.ext" have a "...-t.ext" twin.
export function thumbUrl(src: string): string {
  if (src.startsWith('/product-image/')) return src.replace(/\/main(\?.*)?$/, '/thumb$1');
  return src.includes('/storage/v1/object/public/product-images/') ? src.replace(/-f(\.[a-z]+)$/i, '-t$1') : src;
}
