export type InvoiceData = {
  number: string; issued_at: string; vat_rate: number; subtotal: number; extras: number; total: number;
  seller: { name?: string; city?: string; phone?: string; legal_name?: string; ice?: string; rc_number?: string; rc_city?: string };
  buyer: { name?: string; phone?: string; email?: string; city?: string; address?: string; order_code?: string };
  lines: { name: string; oem: string; qty: number; unit_price: number }[];
};

const round = (n: number) => Math.round(n * 100) / 100;

/** Prices are tax-inclusive; this splits the total into net amount and VAT. */
export function vatBreakdown(total: number, rate: number) {
  const net = rate > 0 ? round(total / (1 + rate / 100)) : total;
  return { net, vat: round(total - net) };
}

/** Moroccan numbers (06..., +2126...) to the digits-only international form wa.me needs. */
export function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('212')) return digits;
  if (digits.startsWith('0')) return `212${digits.slice(1)}`;
  return digits;
}

export const invoiceLink = (origin: string, token: string) => `${origin}/invoice/${token}`;
