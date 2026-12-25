import { expect, it } from 'vitest';
import { withSecurityHeaders } from '@/lib/security-headers';

it('adds protections and keeps the response', async () => {
  const result = withSecurityHeaders(new Response('ok', { status: 201, headers: { 'content-type': 'text/plain' } }));
  expect(result.status).toBe(201);
  expect(result.headers.get('content-type')).toBe('text/plain');
  expect(result.headers.get('content-security-policy')).toContain("frame-ancestors 'self'");
  expect(await result.text()).toBe('ok');
});
