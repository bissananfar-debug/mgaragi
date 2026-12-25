// Logins for stores handed over by the admin: a real email, or a plain login name
// (stored as an internal address that never receives mail).
export const STORE_LOGIN_DOMAIN = 'stores.garagi.local';

export function loginToEmail(input: string): string | null {
  const v = input.trim().toLowerCase();
  if (v.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254 ? v : null;
  return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(v) ? `${v}@${STORE_LOGIN_DOMAIN}` : null;
}

export const isLoginName = (email: string) => email.endsWith(`@${STORE_LOGIN_DOMAIN}`);
export const loginLabel = (email: string) => (isLoginName(email) ? email.slice(0, email.indexOf('@')) : email);

/** 10 characters without look-alikes (0/O, 1/l/I), easy to dictate by phone. */
export function generatePassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => chars[n % chars.length]).join('');
}
