// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AiHints } from '@/components/AiHints';
import { photoAnalysisSchema } from '@/lib/product-draft';

afterEach(cleanup);
const hints = { oem_suggestions: [{ oem: '04E 115 561', confidence: 'medium' as const, basis: 'Golf 7 oil filter' }], price_estimate: { low: 40, high: 90, confidence: 'low' as const, basis: 'Estimate to verify' } };

describe('AI hints', () => {
  it('offers OEM and price suggestions and applies them only on click', () => {
    const onOem = vi.fn(); const onPrice = vi.fn();
    render(<AiHints hints={hints} currentOem="" ar={false} onOem={onOem} onPrice={onPrice} />);
    expect(onOem).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /04E 115 561/ }));
    expect(onOem).toHaveBeenCalledWith('04E 115 561');
    fireEvent.click(screen.getByRole('button', { name: /Utiliser 65 MAD/ }));
    expect(onPrice).toHaveBeenCalledWith(65);
  });
  it('hides OEM suggestions once the seller has an OEM', () => {
    render(<AiHints hints={hints} currentOem="1K0 129" ar={false} onOem={vi.fn()} onPrice={vi.fn()} />);
    expect(screen.queryByText(/04E 115 561/)).toBeNull();
    expect(screen.getByText(/40 – 90 MAD/)).toBeTruthy();
  });
  it('says so when no reference was recognised', () => {
    render(<AiHints hints={{ oem_suggestions: [], price_estimate: null }} currentOem="" ar={false} onOem={vi.fn()} onPrice={vi.fn()} />);
    expect(screen.getByText(/Aucune référence reconnue/)).toBeTruthy();
  });
  it('drops an unusable suggestion instead of failing the whole analysis', () => {
    const base = { name_fr: 'Filtre', name_ar: null, brand: null, oem: null, category: null, condition: null, vehicle_type: null, description: null, fits: null, notes: 'x' };
    expect(photoAnalysisSchema.parse(base)).toMatchObject({ oem_suggestions: [], price_estimate: null });
    expect(photoAnalysisSchema.parse({ ...base, oem_suggestions: [{ oem: 'AB', confidence: 'high', basis: '' }] }).oem_suggestions).toEqual([]);
  });
});
