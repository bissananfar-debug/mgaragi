// Independent decryption with node:crypto, following RFC 8291.
import { createDecipheriv, createECDH, hkdfSync, randomBytes, createPublicKey, verify } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { encryptPayload, generateVapidKeys, isPushEndpoint, vapidHeader } from '@/lib/web-push';

describe('web push', () => {
  it('encrypts so that the subscribed browser can read it', async () => {
    const receiver = createECDH('prime256v1');
    receiver.generateKeys();
    const auth = randomBytes(16);
    const body = Buffer.from(await encryptPayload({ endpoint: '', p256dh: receiver.getPublicKey('base64url'), auth: auth.toString('base64url') }, 'طلب جديد'));
    const salt = body.subarray(0, 16);
    const sender = body.subarray(21, 21 + body[20]!);
    const sealed = body.subarray(21 + body[20]!);
    const derive = (s: Buffer, secret: Buffer, info: Buffer, n: number) => Buffer.from(hkdfSync('sha256', secret, s, info, n));
    const ikm = derive(auth, receiver.computeSecret(sender), Buffer.concat([Buffer.from('WebPush: info\0'), receiver.getPublicKey(), sender]), 32);
    const decipher = createDecipheriv('aes-128-gcm', derive(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), derive(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12));
    decipher.setAuthTag(sealed.subarray(-16));
    const plain = Buffer.concat([decipher.update(sealed.subarray(0, -16)), decipher.final()]);
    expect(plain.at(-1)).toBe(2);
    expect(plain.subarray(0, -1).toString()).toBe('طلب جديد');
  });
  it('signs a VAPID header for the push service origin', async () => {
    const keys = await generateVapidKeys();
    const header = await vapidHeader('https://fcm.googleapis.com/fcm/send/abc', keys, 'mailto:a@b.co');
    const [, head, claims, signature] = /t=([^.]+)\.([^.]+)\.([^,]+),/.exec(header)!;
    expect(JSON.parse(Buffer.from(claims!, 'base64url').toString()).aud).toBe('https://fcm.googleapis.com');
    const { d: _private, ...jwk } = keys.privateJwk;
    expect(verify('sha256', Buffer.from(`${head}.${claims}`), { key: createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(signature!, 'base64url'))).toBe(true);
  });
  it('only posts to known push services', () => {
    expect(isPushEndpoint('https://web.push.apple.com/x')).toBe(true);
    expect(isPushEndpoint('https://updates.push.services.mozilla.com/x')).toBe(true);
    for (const bad of ['http://fcm.googleapis.com/x', 'https://evil.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://fcm.googleapis.com:8443/x', 'nonsense']) expect(isPushEndpoint(bad)).toBe(false);
  });
});
