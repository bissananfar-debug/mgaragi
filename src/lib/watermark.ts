// Burns the Garagima signature into a photo, so copies keep it.
import mark from '@/assets/garagi-mark.png';

const LATIN = 'GARAGIMA';
const ARABIC = 'كراجي المغرب';
const LATIN_FONT = '800 100px Archivo, sans-serif';
const ARABIC_FONT = '700 68px Cairo, sans-serif';

// The logo file has a light background: turn it into a clean white silhouette.
async function loadLogo(): Promise<HTMLCanvasElement | null> {
  try {
    const bitmap = await createImageBitmap(await (await fetch(mark)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0); bitmap.close();
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const p = image.data;
    for (let i = 0; i < p.length; i += 4) {
      const ink = Math.min(1, Math.max(0, (228 - Math.min(p[i]!, p[i + 1]!, p[i + 2]!)) / 60));
      p[i] = p[i + 1] = p[i + 2] = 255;
      p[i + 3] = Math.round(p[i + 3]! * ink);
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  } catch { return null; }
}

let ready: Promise<HTMLCanvasElement | null> | undefined;
// The site's fonts may not be in use on the current page yet; a failure only means a system font.
const prepare = () => (ready ??= Promise.all([
  loadLogo(),
  document.fonts?.load(LATIN_FONT, LATIN).catch(() => []),
  document.fonts?.load(ARABIC_FONT, ARABIC).catch(() => []),
]).then(([logo]) => logo));

function shadow(ctx: CanvasRenderingContext2D, size: number) {
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = size;
  ctx.shadowOffsetY = size / 4;
}

/** Logo, then the two names stacked, ending at the bottom right corner. */
function signature(ctx: CanvasRenderingContext2D, logo: HTMLCanvasElement | null, width: number, height: number) {
  const unit = Math.min(width, height);
  const scale = (unit * 0.052) / 100;
  ctx.save();
  // A soft shade under the corner keeps the white signature readable on light photos.
  const shade = ctx.createRadialGradient(width, height, 0, width, height, unit * 0.5);
  shade.addColorStop(0, 'rgba(0,0,0,0.45)');
  shade.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width - unit * 0.04, height - unit * 0.04);
  ctx.scale(scale, scale);
  shadow(ctx, unit * 0.012);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = LATIN_FONT;
  ctx.letterSpacing = '6px';
  const latin = ctx.measureText(LATIN).width;
  ctx.fillText(LATIN, -latin, -82);
  ctx.letterSpacing = '0px';
  ctx.font = ARABIC_FONT;
  ctx.textAlign = 'right';
  ctx.fillText(ARABIC, -6, -4);
  const block = Math.max(latin, ctx.measureText(ARABIC).width);
  if (logo) {
    const h = 172;
    const w = (h * logo.width) / logo.height;
    ctx.fillRect(-block - 26, -160, 4, 164);
    ctx.drawImage(logo, -block - 48 - w, -164, w, h);
  }
  ctx.restore();
}

/** A barely visible logo in the middle: cropping the corner is not enough. */
function ghost(ctx: CanvasRenderingContext2D, logo: HTMLCanvasElement, width: number, height: number) {
  const h = Math.min(width, height) * 0.42;
  const w = (h * logo.width) / logo.height;
  ctx.save();
  ctx.globalAlpha = 0.12;
  shadow(ctx, h * 0.04);
  ctx.drawImage(logo, (width - w) / 2, (height - h) / 2, w, h);
  ctx.restore();
}

export async function watermark(blob: Blob): Promise<Blob | null> {
  try {
    const [bitmap, logo] = await Promise.all([createImageBitmap(blob), prepare()]);
    const { width, height } = bitmap;
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0); bitmap.close();
    if (logo) ghost(ctx, logo, width, height);
    signature(ctx, logo, width, height);
    return await new Promise((resolve) => canvas.toBlob(resolve, blob.type, 0.88));
  } catch { return null; }
}
