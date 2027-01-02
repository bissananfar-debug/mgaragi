import { useEffect, useState } from 'react';
import qrcode from 'qrcode-generator';
import type { ClinicPage } from '@/lib/eclinic.functions';
import { useLanguage } from './shared';

const GOLD = '#e9c46a';
// التخصص: [لون أول، لون ثان، ملف الخلفية]
const themes: Record<string, [string, string, string]> = {
  'طب الأسنان': ['#08275a', '#1668b0', 'dentist'], 'أمراض القلب': ['#8f1830', '#1c1440', 'cardiology'],
  'طب العيون': ['#0a2d55', '#1b78ad', 'ophthalmology'], 'العظام والمفاصل': ['#27415a', '#7891a6', 'orthopedics'],
  'طب الأطفال': ['#1e7f92', '#7cc3c9', 'pediatrics'], 'طب النساء': ['#351257', '#8a3f8f', 'gynecology'],
  'الأمراض الجلدية': ['#5a3825', '#b98a67', 'dermatology'], 'الطب العام': ['#0b3a66', '#1a8c93', 'general'],
  'الطب النفسي': ['#3a1d5c', '#1c7a85', 'psychiatry'], 'الغدد والسكري': ['#2c1250', '#5b2a86', 'endocrinology'],
};
const designs = [null, ['#071226', '#142c52'], ['#2b1650', '#17627f'], ['#1b2733', '#5b6f82']] as const;

function art(x: CanvasRenderingContext2D, kind: string) {
  const shade = (c1: string, c2: string, c3: string) => { const g = x.createRadialGradient(-35, -55, 8, 0, 0, 165); g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c3); return g; };
  const fill = (d: string, f: string | CanvasGradient) => { x.fillStyle = f; x.fill(new Path2D(d)); };
  const pen = (d: string, c: string | CanvasGradient, w: number) => { x.strokeStyle = c; x.lineWidth = w; x.stroke(new Path2D(d)); };
  x.lineCap = x.lineJoin = 'round'; x.shadowColor = '#0008'; x.shadowBlur = 25; x.shadowOffsetY = 12;
  const ring = (from: number, to: number) => { x.strokeStyle = GOLD; x.lineWidth = 9; x.beginPath(); x.ellipse(0, 5, 165, 52, -0.28, from, to); x.stroke(); };
  if (kind === 'dentist') {
    ring(Math.PI, Math.PI * 2);
    fill('M-65-115C-125-115-130-45-98 5C-75 45-80 135-42 135C-10 135-25 40 0 40C25 40 10 135 42 135C80 135 75 45 98 5C130-45 125-115 65-115C35-115 22-95 0-95C-22-95-35-115-65-115Z', shade('#ffffff', '#e8f3ff', '#8fb8df'));
    pen('M-80-75Q-65-100-35-95', '#fff', 10); ring(0, Math.PI);
  } else if (kind === 'cardiology') {
    pen('M-5-70C-10-130 45-150 70-105', shade('#ff9a8a', '#d92b3a', '#7a0c1c'), 32); pen('M-45-55V-135', shade('#9fd0ff', '#3579c4', '#123a6d'), 28);
    fill('M0 130C-80 85-125 25-105-35C-90-85-35-85-5-55C35-95 105-75 108-15C110 50 60 100 0 130Z', shade('#ff8f86', '#c51f35', '#5d0715'));
    pen('M-5-50Q15 20-20 90M8 0Q45 20 65 55M-2 30Q-40 35-70 10', '#ffb4a8', 5);
    x.shadowColor = GOLD; pen('M-170 20H-75L-50-20L-20 75L10-50L35 40L52 20H170', GOLD, 7);
  } else if (kind === 'ophthalmology') {
    x.strokeStyle = GOLD; x.lineWidth = 3; for (const r of [115, 150]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    pen('M-175 0H-135M135 0H175M0-175V-135M0 135V175', GOLD, 3);
    const eye = 'M-140 0Q0-130 140 0Q0 130-140 0Z';
    fill(eye, shade('#ffffff', '#e6f1fa', '#9fbbd3')); x.save(); x.clip(new Path2D(eye));
    for (const [r, f] of [[62, shade('#8fe3ff', '#1f7fc0', '#08304f')], [27, '#041422']] as const) { x.fillStyle = f; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }
    x.restore(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-20, -22, 13, 0, 7); x.fill(); pen(eye, GOLD, 7);
  } else if (kind === 'orthopedics') {
    const bone = shade('#ffffff', '#e9dfc8', '#a2916e');
    pen('M-40-145L0-35', bone, 48); pen('M5 45L-25 150', bone, 44); pen('M-55 55L-70 150', bone, 18);
    for (const [px, py, r] of [[-15, -22, 38], [28, -28, 32], [-8, 34, 34], [24, 32, 30], [68, 0, 24]] as const) { x.fillStyle = bone; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    pen('M-40 5Q10-10 55 8', GOLD, 7);
  } else if (kind === 'pediatrics' || kind === 'general') {
    const steel = shade('#ffffff', '#cfe3ee', '#6e93a8');
    pen('M-95-130H-115V-40C-115 55 25 55 25-40V-130H5', steel, 17); pen('M-45 30V65C-45 165 115 165 115 45', steel, 17);
    x.fillStyle = steel; x.beginPath(); x.arc(115, 15, 40, 0, 7); x.fill(); pen('M130 15a15 15 0 1 1-30 0a15 15 0 1 1 30 0', GOLD, 7);
    if (kind === 'pediatrics') fill('M-45-55C-70-90-125-60-100-15L-45 25L10-15C35-60-20-90-45-55Z', shade('#ffd9d0', '#ff9c8f', '#c95f66'));
  } else if (kind === 'gynecology') {
    for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); fill('M0 0C-55-50-40-115 0-150C40-115 55-50 0 0Z', shade('#ffe3f1', '#e58bbd', '#8e3a78')); x.restore(); }
    x.fillStyle = GOLD; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill();
  } else {
    fill('M0-145C85-45 112 15 88 70C58 148-58 148-88 70C-112 15-85-45 0-145Z', shade('#fff4e8', '#f0bd93', '#a96c47'));
    pen('M-55 45Q-45 95 10 105', '#fff', 10); ring(0, Math.PI);
  }
}

function draw(c: ClinicPage, index: number, photo: HTMLImageElement | null) {
  const W = 1020, H = 660;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext('2d')!;
  const [a, b, kind] = themes[c.specialty_ar] ?? themes['الطب العام']!;
  const [from, to] = designs[index] ?? [a, b];
  const bg = x.createLinearGradient(0, H, W, 0);
  bg.addColorStop(0, from); bg.addColorStop(1, to);
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  if (photo) x.drawImage(photo, 0, 0, W, H); // خلفية يوفرها صاحب الموقع
  else {
    x.strokeStyle = '#fff'; x.globalAlpha = 0.1; x.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(-20, 20 + i * 11); x.bezierCurveTo(230, 260 - i * 6, 120 + i * 9, -90, 520, -10 - i * 3); x.stroke(); x.beginPath(); x.moveTo(520, H + 10 + i * 3); x.bezierCurveTo(900 - i * 9, H + 90, 760, H - 260 + i * 6, W + 20, H - 20 - i * 11); x.stroke(); }
    x.globalAlpha = 1;
    // شريط ذهبي في الزاوية
    const gold = x.createLinearGradient(700, 0, W, 240); gold.addColorStop(0, '#a87922'); gold.addColorStop(0.5, '#fff0b8'); gold.addColorStop(1, '#a87922');
    x.strokeStyle = gold;
    for (const [w, d] of [[26, 0], [4, 34]] as const) { x.lineWidth = w; x.beginPath(); x.moveTo(760 - d * 2, -10); x.quadraticCurveTo(930 - d, 50 + d, W + 10, 200 + d * 2); x.stroke(); }
    x.save(); x.translate(235, 315); x.scale(1.05, 1.05); art(x, kind); x.restore();
    x.fillStyle = GOLD; x.textAlign = 'center'; x.font = '40px serif';
    for (const [px, py] of [[75, 150], [405, 150], [420, 480], [60, 470]] as const) x.fillText('✦', px, py);
  }
  const line = (s: string, y: number, size: number, o: { bold?: boolean; rtl?: boolean; fill?: string } = {}) => {
    if (!s) return;
    x.font = `${o.bold ? 'bold ' : ''}${size}px Cairo, Tajawal, Tahoma, Arial, sans-serif`;
    x.direction = o.rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.fillStyle = o.fill ?? '#fff';
    x.shadowColor = '#0009'; x.shadowBlur = 6; x.fillText(s, photo ? 742 : 715, y, photo ? 490 : 530); x.shadowBlur = 0;
  };
  const en = c.card_lang2 === 'en';
  line(`د. ${c.name_ar.replace(/^(د\.|الدكتورة?)\s*/, '')}`, 150, 58, { bold: true, rtl: true });
  line(c.specialty_ar, 208, 33, { rtl: true });
  x.fillStyle = GOLD; x.fillRect(photo ? 510 : 470, 238, photo ? 465 : 490, 3);
  line(`Dr. ${((en && c.name_en) || c.name_fr).replace(/^dr\.?\s*/i, '')}`, 298, 44, { bold: true });
  line(en ? c.specialty_en : c.specialty_fr, 342, 29);
  line([c.phone_mobile, c.phone_fixed].filter(Boolean).map(p => `☎ ${p}`).join('    '), 420, 31, { bold: true, fill: GOLD });
  line([c.address, c.city_ar].filter(Boolean).join(' - '), 468, 25, { rtl: true });
  line([c.address_latin, en ? c.city_en : c.city_fr].filter(Boolean).join(', '), 503, 22);
  const url = `${location.origin}/dr/${c.slug}`;
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  const n = qr.getModuleCount(), cell = Math.floor(132 / n), size = cell * n, left = W - 40 - size, top = H - 40 - size;
  x.fillStyle = '#fff'; x.fillRect(left - 9, top - 9, size + 18, size + 18);
  x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect(left + k * cell, top + r * cell, cell, cell);
  x.font = '19px Arial'; x.direction = 'ltr'; x.textAlign = 'left'; x.fillStyle = '#fff';
  x.fillText(url.replace(/^https?:\/\//, ''), 40, H - 32, 700);
  return canvas.toDataURL('image/png');
}

function printSheet(src: string) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<style>@page{size:A4;margin:10mm}body{margin:0;display:grid;grid-template-columns:repeat(2,85mm);gap:0 4mm;justify-content:center}img{width:85mm;height:55mm;display:block}</style>${`<img src="${src}">`.repeat(10)}`);
  w.document.close();
  w.onload = () => w.print();
  setTimeout(() => w.print(), 500);
}

export function CardStudio({ c }: { c: ClinicPage }) {
  const { t } = useLanguage();
  const [cards, setCards] = useState<string[]>([]);
  const [pick, setPick] = useState(0);
  useEffect(() => {
    const render = (photo: HTMLImageElement | null) => setCards((photo ? [0] : designs.map((_, i) => i)).concat(photo ? designs.map((_, i) => i) : []).map((d, i) => draw(c, d, photo && i === 0 ? photo : null)));
    const img = new Image();
    img.onload = () => render(img); img.onerror = () => render(null);
    img.src = `/cards/${(themes[c.specialty_ar] ?? themes['الطب العام']!)[2]}.jpg`;
  }, [c]);
  const chosen = cards[pick];
  if (!chosen) return null;
  return <div>
    <h3>{t('بطاقة العمل: اختر التصميم', 'Carte de visite : choisissez')}</h3>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
      {cards.map((src, i) => <button type="button" key={i} aria-pressed={pick === i} onClick={() => setPick(i)} style={{ padding: 4, borderRadius: 12, background: 'none', cursor: 'pointer', border: pick === i ? '3px solid #1677d2' : '3px solid transparent' }}><img src={src} alt={`${i + 1}`} style={{ width: '100%', display: 'block', borderRadius: 8, boxShadow: '0 4px 14px #0003' }} /></button>)}
    </div>
    <p><a className="btn btn-blue" href={chosen} download={`${c.slug}-card.png`}>{t('تنزيل', 'Télécharger')}</a>{' '}
      <button type="button" className="btn btn-green" onClick={() => printSheet(chosen)}>{t('طباعة (10 بطاقات في A4)', 'Imprimer (10 par A4)')}</button></p>
  </div>;
}
