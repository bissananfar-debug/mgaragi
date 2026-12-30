// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const update = vi.fn(() => ({ eq: async () => ({ error: null }) }));
const analyze = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ update }) } }));
vi.mock('@/lib/oem-review.functions', () => ({ suggestOemForProduct: (...args: unknown[]) => analyze(...args) }));

import { OemAssist } from '@/components/OemAssist';
afterEach(() => { cleanup(); update.mockClear(); analyze.mockReset(); });

const found = { ok: true, read: '04E115561', suggestions: [{ oem: '04E 115 562', confidence: 'low', basis: 'similar filter' }], price: { low: 40, high: 90, confidence: 'low', basis: 'estimate' }, photos: 2 };

describe('OEM assistant', () => {
  it('shows what the AI read and saves only the reference the admin picks', async () => {
    analyze.mockResolvedValue(found);
    const onSaved = vi.fn(async () => undefined);
    render(<OemAssist productId="p1" ar={false} onSaved={onSaved} />);
    fireEvent.click(screen.getByRole('button', { name: /Trouver l'OEM/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /04E115561/ })).toBeTruthy());
    expect(update).not.toHaveBeenCalled();
    expect(screen.getByText(/40 – 90 MAD/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /04E115561/ }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(update).toHaveBeenCalledWith({ oem: '04E115561' });
  });
  it('refuses a made-up reference typed by hand', async () => {
    render(<OemAssist productId="p1" ar={false} onSaved={vi.fn(async () => undefined)} />);
    fireEvent.change(screen.getByLabelText('Référence OEM'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(screen.getByText(/Référence refusée/)).toBeTruthy());
    expect(update).not.toHaveBeenCalled();
  });
  it('explains when there is no photo to analyse', async () => {
    analyze.mockResolvedValue({ ok: false, reason: 'no-photo' });
    render(<OemAssist productId="p1" ar={false} onSaved={vi.fn(async () => undefined)} />);
    fireEvent.click(screen.getByRole('button', { name: /Trouver l'OEM/ }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Aucune photo analysable/));
  });
});
