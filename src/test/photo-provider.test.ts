import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyzeConfiguredPartImages, analyzeWithGemini, photoProviderMessage, PhotoProviderError } from '@/lib/photo-provider.server';

const gateway = vi.hoisted(() => vi.fn());
vi.mock('@/lib/ai-responses.server', () => ({ analyzePartImages: gateway, PHOTO_ANALYSIS_JSON_SCHEMA: { type: 'object' } }));
const suggestions = { name_fr: 'Filtre', name_ar: 'فلتر', brand: null, oem: 'AB-123', category: 'engine', condition: null, vehicle_type: 'car', description: null, fits: null, notes: 'À vérifier · يجب التحقق' };
const image = 'data:image/jpeg;base64,YQ==';
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('configured photo analysis', () => {
  it('uses Gemini with a server key and returns only validated suggestions', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-only');
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(suggestions) }] } }] })));
    vi.stubGlobal('fetch', fetcher);
    expect(await analyzeConfiguredPartImages(new Request('https://example.com'), [image])).toEqual({ ...suggestions, oem_suggestions: [], price_estimate: null });
    const body = JSON.parse(fetcher.mock.calls[0]?.[1].body);
    expect(body.contents[0].parts[0]).toEqual({ inlineData: { mimeType: 'image/jpeg', data: 'YQ==' } });
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(gateway).not.toHaveBeenCalled();
  });
  it('retains Lovable when the Gemini key is absent', async () => {
    vi.stubEnv('GEMINI_API_KEY', ''); gateway.mockResolvedValue(suggestions);
    expect(await analyzeConfiguredPartImages(new Request('https://example.com'), [image])).toEqual(suggestions);
    expect(gateway).toHaveBeenCalledOnce();
  });
  it('does not invent missing OEM or fitment fields', async () => {
    const unknown = { ...suggestions, oem: null, fits: null };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(unknown) }] } }] }))));
    expect(await analyzeWithGemini([image], 'test-only')).toEqual({ ...unknown, oem_suggestions: [], price_estimate: null });
  });
  it.each([401, 403, 429, 500])('handles HTTP %s without leaking provider bodies or replaying', async status => {
    vi.stubEnv('GEMINI_API_KEY', 'test-only');
    const fetcher = vi.fn().mockResolvedValue(new Response('private-provider-body', { status })); vi.stubGlobal('fetch', fetcher);
    try { await analyzeConfiguredPartImages(new Request('https://example.com'), [image]); throw new Error('Expected rejection'); }
    catch (error) { expect(error).toBeInstanceOf(PhotoProviderError); expect(photoProviderMessage(error)).not.toContain('private-provider-body'); }
    expect(fetcher).toHaveBeenCalledOnce(); expect(gateway).not.toHaveBeenCalled();
  });
  it('rejects invalid suggestions', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"oem":123}' }] } }] }))));
    await expect(analyzeWithGemini([image], 'test-only')).rejects.toThrow();
  });
  it('rejects blocked or truncated responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: 'SAFETY' }] }))));
    await expect(analyzeWithGemini([image], 'test-only')).rejects.toThrow(PhotoProviderError);
  });
});
describe('OEM and price suggestions', () => {
  it('returns Gemini suggestions separately and keeps the oem field untouched', async () => {
    const answer = { name_fr: 'Filtre à huile', name_ar: null, brand: null, oem: null, category: 'engine', condition: 'adaptable', vehicle_type: 'car', description: null, fits: null, notes: 'À vérifier',
      oem_suggestions: [{ oem: '04E115561', confidence: 'medium', basis: 'Golf 7 1.4 TSI' }], price_estimate: { low: 40, high: 90, confidence: 'low', basis: 'Estimation' } };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(answer) }] } }] }), { status: 200 })));
    const result = await analyzeWithGemini(['data:image/jpeg;base64,YQ=='], 'test-only');
    expect(result.oem).toBeNull();
    expect(result.oem_suggestions).toEqual(answer.oem_suggestions);
    expect(result.price_estimate).toEqual(answer.price_estimate);
  });
});
