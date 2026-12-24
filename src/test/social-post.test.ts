import { describe, expect, it, vi } from 'vitest';
import { buildCaption, isPublicJpeg, postToFacebook, postToInstagram, redact, resolveAccount } from '@/lib/social-post';

const cfg = { pageId: 'PAGE', pageToken: 'TOKEN', igUserId: 'IG', version: 'v26.0' };
const reply = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => body }) as Response;
const product = { id: 'p1', name_fr: 'Plaquettes de frein', name_ar: 'فرامل', brand: 'Bosch', oem: '0 986 424', price: 350, old_price: 500, vendor: 'Auto Rabat', city: 'Rabat' };

describe('social posting', () => {
  it('writes a caption with price, discount, seller and link', () => {
    const text = buildCaption(product, 'https://garagima.com/product/p1');
    expect(text).toContain('350 MAD'); expect(text).toContain('au lieu de'); expect(text).toContain('Auto Rabat — Rabat'); expect(text).toContain('https://garagima.com/product/p1');
    expect(text.length).toBeLessThan(1800);
  });
  it('accepts only public https JPEG for Instagram', () => {
    expect(isPublicJpeg('https://x.supabase.co/storage/v1/object/public/product-images/a.jpg')).toBe(true);
    expect(isPublicJpeg('https://x.co/a.png')).toBe(false); expect(isPublicJpeg('data:image/jpeg;base64,AA')).toBe(false); expect(isPublicJpeg(null)).toBe(false);
  });
  it('posts a photo to the Facebook page', async () => {
    const fetcher = vi.fn(async () => reply({ id: '1', post_id: 'PAGE_1' }));
    expect(await postToFacebook(fetcher as never, cfg, 'https://x/a.jpg', 'hello')).toBe('PAGE_1');
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, { body: URLSearchParams }];
    expect(url).toBe('https://graph.facebook.com/v26.0/PAGE/photos');
    expect(init.body.get('url')).toBe('https://x/a.jpg'); expect(init.body.get('caption')).toBe('hello');
  });
  it('creates, waits for and publishes an Instagram container', async () => {
    const answers = [reply({ id: 'C1' }), reply({ status_code: 'IN_PROGRESS' }), reply({ status_code: 'FINISHED' }), reply({ id: 'M1' })];
    const fetcher = vi.fn(async () => answers.shift()!);
    expect(await postToInstagram(fetcher as never, cfg, 'https://x/a.jpg', 'hi', async () => undefined)).toBe('M1');
    expect(fetcher.mock.calls.map(c => (c as unknown as [string])[0].replace(/\?.*/, ''))).toEqual([
      'https://graph.facebook.com/v26.0/IG/media', 'https://graph.facebook.com/v26.0/C1', 'https://graph.facebook.com/v26.0/C1', 'https://graph.facebook.com/v26.0/IG/media_publish']);
  });
  it('reports Graph errors without the token', async () => {
    const fetcher = vi.fn(async () => reply({ error: { code: 190, message: 'Invalid OAuth access token' } }, false));
    await expect(postToFacebook(fetcher as never, cfg, 'https://x/a.jpg', 'c')).rejects.toThrow('190: Invalid OAuth access token');
    await expect(postToInstagram(fetcher as never, cfg, 'https://x/a.png', 'c')).rejects.toThrow('public JPEG');
  });
});

describe('finding the page from the token', () => {
  const wrong = { pageId: 'EAAGabcdefghijklmnop', igUserId: 'EAAGqrstuvwxyz123456', pageToken: ' TOKEN ', version: 'v26.0' };
  it('works with a Page token and ignores ids that are not numbers', async () => {
    const answers = [reply({ error: { code: 100, message: 'nonexisting field (accounts)' } }, false), reply({ id: '10', name: 'Garagi', instagram_business_account: { id: '20', username: 'garagi' } })];
    const fetcher = vi.fn(async () => answers.shift()!);
    expect(await resolveAccount(fetcher as never, wrong)).toEqual({ pageId: '10', pageName: 'Garagi', pageToken: 'TOKEN', igUserId: '20', igName: 'garagi' });
  });
  it('takes the Page token from a User token', async () => {
    const fetcher = vi.fn(async () => reply({ data: [{ id: '10', name: 'Garagi', access_token: 'PAGETOKEN' }] }));
    expect(await resolveAccount(fetcher as never, wrong)).toMatchObject({ pageId: '10', pageToken: 'PAGETOKEN', igUserId: undefined });
  });
  it('never repeats a token in an error', () => {
    expect(redact("Object with ID 'EAAYGVcO0y54BTfLtxNWbr5' does not exist")).toBe("Object with ID '•••' does not exist");
  });
});
