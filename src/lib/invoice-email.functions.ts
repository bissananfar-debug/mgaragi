import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { InvoiceData } from './invoice';
import { invoiceLink } from './invoice';

const escape = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// Sends the private invoice link by e-mail through Resend, when a key is configured.
export const emailInvoice = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ invoiceId: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    const apiKey = process.env['RESEND_API_KEY'];
    const from = process.env['INVOICE_FROM_EMAIL'];
    if (!apiKey || !from) return { ok: false as const, reason: 'not-configured' as const };
    const { data: invoice } = await context.supabase.from('invoices').select('id, number, token, buyer, seller, total').eq('id', data.invoiceId).maybeSingle();
    if (!invoice) return { ok: false as const, reason: 'not-found' as const };
    const buyer = invoice.buyer as InvoiceData['buyer']; const seller = invoice.seller as InvoiceData['seller'];
    if (!buyer.email) return { ok: false as const, reason: 'no-email' as const };
    const link = invoiceLink(new URL(getRequest().url).origin, invoice.token);
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from, to: [buyer.email], subject: `Facture ${invoice.number} · ${seller.name ?? 'Garagi'}`,
          html: `<p>Bonjour ${escape(buyer.name ?? '')},</p><p>Votre facture <b>${escape(invoice.number)}</b> (${Number(invoice.total).toFixed(2)} MAD) de <b>${escape(seller.name ?? '')}</b> est disponible :</p><p><a href="${link}">${link}</a></p><p dir="rtl">مرحبا، فاتورتك رقم ${escape(invoice.number)} متاحة على الرابط أعلاه.</p>`,
        }),
      });
      if (!response.ok) { console.error('Invoice e-mail failed', response.status); return { ok: false as const, reason: 'provider' as const }; }
      await context.supabase.rpc('vendor_mark_invoice_sent', { _invoice_id: invoice.id });
      return { ok: true as const };
    } catch { console.error('Invoice e-mail failed'); return { ok: false as const, reason: 'provider' as const }; }
  });
