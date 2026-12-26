// Store link, QR code and business card, all drawn in the browser.
import qrcode from './third-party/qrcode';
import newCar from '@/assets/garagi-car-unbranded.jpg';
import streetCar from '@/assets/hero.jpg';
import motoStreet from '@/assets/hero-moto.jpg';
import shopShelves from '@/assets/store-cover.jpg';
import engineParts from '@/assets/engine.jpg';
import brakeParts from '@/assets/brakes.jpg';
import motoParts from '@/assets/moto.jpg';

// Each trade shows its own vehicles (the wide photo) and its own parts (the round one).
export const SPECIALTIES = {
  new: { ar: 'قطع جديدة وأصلية', fr: 'Pièces neuves et d’origine', scene: newCar, parts: engineParts, crop: [0.25, 0, 0.75, 1] },
  used: { ar: 'قطع غيار مستعملة', fr: 'Pièces d’occasion', scene: streetCar, parts: brakeParts, crop: [0, 0.15, 0.66, 0.85] },
  moto: { ar: 'دراجات نارية وقطع غيارها', fr: 'Motos et pièces moto', scene: motoStreet, parts: motoParts, crop: [0, 0.1, 0.75, 0.9] },
  mechanic: { ar: 'قطع غيار السيارات', fr: 'Pièces auto', scene: shopShelves, parts: engineParts, crop: [0, 0, 1, 1] },
  brakes: { ar: 'الفرامل والتعليق', fr: 'Freinage et suspension', scene: newCar, parts: brakeParts, crop: [0.25, 0, 0.75, 1] },
} as const;
export type Specialty = keyof typeof SPECIALTIES;

export const DESIGNS = {
  classic: { ar: 'أنيق فاتح', fr: 'Clair', bg: ['#ffffff', '#f3f5f9'], side: '#1b3a66', ink: '#14233d', soft: '#5a6b86', accent: '#e39a1f' },
  workshop: { ar: 'ورشة داكن', fr: 'Atelier', bg: ['#191c22', '#2a2f38'], side: '#f0a020', ink: '#ffffff', soft: '#c3cad6', accent: '#f0a020' },
  road: { ar: 'طريق أزرق', fr: 'Route', bg: ['#1b3a66', '#0d213f'], side: '#d9452f', ink: '#ffffff', soft: '#bfd0ea', accent: '#ffb648' },
} as const;
export type Design = keyof typeof DESIGNS;

export const isValidSlug = (s: string) => /^[a-z0-9][a-z0-9-]{2,39}$/.test(s);
/** Latin name as typed, reduced to what a link may hold. */
export const toSlug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 40);

export function drawQr(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const count = code.getModuleCount();
  // Four empty modules around the code, as scanners expect.
  const cell = size / (count + 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) {
    if (code.isDark(r, c)) ctx.fillRect(Math.floor(x + (c + 4) * cell), Math.floor(y + (r + 4) * cell), Math.ceil(cell), Math.ceil(cell));
  }
}

export type CardData = { store: string; owner: string; phone: string; address: string; link: string; specialty: Specialty };

// 85 × 55 mm at 300 dpi.
export const CARD_WIDTH = 1004;
export const CARD_HEIGHT = 650;

const FONT = 'Cairo, Archivo, sans-serif';

export const loadCardFonts = () => Promise.all([`800 40px Cairo`, `600 30px Cairo`, `700 30px Archivo`].map((f) => document.fonts?.load(f, 'Aa كراجي').catch(() => [])));

/** One line, right-aligned at `right`, shrunk until it fits `width`. */
function line(ctx: CanvasRenderingContext2D, text: string, right: number, y: number, width: number, size: number, weight: number, color: string) {
  if (!text) return;
  const rtl = /[\u0600-\u06FF]/.test(text);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'right';
  ctx.fillStyle = color;
  let s = size;
  do { ctx.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (ctx.measureText(text).width > width && s > 16);
  ctx.fillText(text, right, y, width);
}

export type CardPhotos = { scene: CanvasImageSource; parts: CanvasImageSource };

const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('image'));
  image.src = src;
});

/** `ownScene`: a photo of the seller's shop, used instead of the standard one. */
export async function loadCardPhotos(specialty: Specialty, ownScene?: string): Promise<CardPhotos> {
  const [scene, parts] = await Promise.all([load(ownScene || SPECIALTIES[specialty].scene), load(SPECIALTIES[specialty].parts)]);
  return { scene, parts };
}

/** Fills the box without stretching, using only the `crop` part of the photo (fractions). */
function cover(ctx: CanvasRenderingContext2D, image: CanvasImageSource, x: number, y: number, w: number, h: number, crop: readonly number[] = [0, 0, 1, 1]) {
  const { width, height } = image as { width: number; height: number };
  const [cx = 0, cy = 0, cw = 1, ch = 1] = crop;
  const scale = Math.max(w / (width * cw), h / (height * ch));
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(image, width * cx + (width * cw - sw) / 2, height * cy + (height * ch - sh) / 2, sw, sh, x, y, w, h);
}

const PHOTO = 340;

export function drawCard(ctx: CanvasRenderingContext2D, data: CardData, design: Design, photos: CardPhotos, ownScene = false) {
  const d = DESIGNS[design];
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;
  const label = SPECIALTIES[data.specialty];
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = d.bg[1];
  ctx.fillRect(0, 0, W, H);
  cover(ctx, photos.scene, 0, 0, W, PHOTO, ownScene ? undefined : label.crop);

  // Shade the top so the platform name stays readable on any photo.
  const shade = ctx.createLinearGradient(0, 0, 0, 120);
  shade.addColorStop(0, 'rgba(0,0,0,0.6)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, 120);
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 28px ${FONT}`;
  ctx.fillText('GARAGIMA · كراجي المغرب', 32, 48);

  // A slanted edge between the photo and the details.
  ctx.fillStyle = d.side;
  ctx.beginPath(); ctx.moveTo(0, PHOTO - 16); ctx.lineTo(W, PHOTO - 58); ctx.lineTo(W, PHOTO - 40); ctx.lineTo(0, PHOTO + 4); ctx.fill();
  const panel = ctx.createLinearGradient(0, PHOTO - 40, 0, H);
  panel.addColorStop(0, d.bg[0]);
  panel.addColorStop(1, d.bg[1]);
  ctx.fillStyle = panel;
  ctx.beginPath(); ctx.moveTo(0, PHOTO + 2); ctx.lineTo(W, PHOTO - 42); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();

  // The parts, in a ring over the edge.
  const cx = 158;
  const cy = 312;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = d.side;
  ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.clip();
  cover(ctx, photos.parts, cx - 108, cy - 108, 216, 216);
  ctx.restore();

  const right = W - 40;
  const width = 630;
  // The trade, on a tag sitting on the photo.
  ctx.font = `800 36px ${FONT}`;
  const tag = Math.min(width, ctx.measureText(label.ar).width) + 48;
  ctx.fillStyle = d.side;
  ctx.beginPath(); ctx.roundRect(right - tag, 190, tag, 64, 14); ctx.fill();
  line(ctx, label.ar, right - 24, 235, tag - 48, 36, 800, '#ffffff');

  line(ctx, data.store, right, 392, width, 58, 800, d.ink);
  line(ctx, [data.owner, label.fr].filter(Boolean).join(data.owner && /[\u0600-\u06FF]/.test(data.owner) ? '  |  ' : ' · '), right, 440, width, 28, 600, d.soft);
  ctx.fillStyle = d.accent;
  ctx.fillRect(right - 120, 460, 120, 6);
  line(ctx, data.phone, right, 532, width, 54, 800, d.ink);
  // A long address takes two lines.
  const words = data.address.split(/\s+/).filter(Boolean);
  ctx.font = `600 28px ${FONT}`;
  let first = words.length;
  while (first > 1 && ctx.measureText(words.slice(0, first).join(' ')).width > width) first--;
  line(ctx, words.slice(0, first).join(' '), right, 582, width, 28, 600, d.soft);
  line(ctx, words.slice(first).join(' '), right, 620, width, 28, 600, d.soft);

  drawQr(ctx, data.link, 40, 436, 190);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = d.ink;
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText('امسح لزيارة المتجر', 135, 642);
  ctx.restore();
}

/** A4 at 300 dpi with ten cards, ready for a print shop. */
export function drawSheet(ctx: CanvasRenderingContext2D, card: HTMLCanvasElement) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 2480, 3508);
  const left = (2480 - CARD_WIDTH * 2) / 2;
  const top = (3508 - CARD_HEIGHT * 5) / 2;
  ctx.strokeStyle = '#999999';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 2; col++) {
    const x = left + col * CARD_WIDTH;
    const y = top + row * CARD_HEIGHT;
    ctx.drawImage(card, x, y);
    ctx.strokeRect(x, y, CARD_WIDTH, CARD_HEIGHT);
  }
}
