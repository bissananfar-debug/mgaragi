import { describe, expect, it } from 'vitest';
import { generatePassword, isLoginName, loginLabel, loginToEmail } from '@/lib/store-login';

describe('store logins', () => {
  it('accepts an email or a login name', () => {
    expect(loginToEmail(' Owner@Gmail.com ')).toBe('owner@gmail.com');
    expect(loginToEmail('0612345678')).toBe('0612345678@stores.garagi.local');
    expect(loginLabel('0612345678@stores.garagi.local')).toBe('0612345678');
    expect(isLoginName('owner@gmail.com')).toBe(false);
  });
  it('rejects unusable values', () => {
    for (const bad of ['ab', 'with space', 'a@b', 'متجر', '']) expect(loginToEmail(bad)).toBeNull();
  });
  it('generates a long enough password', () => {
    expect(generatePassword()).toMatch(/^[a-z2-9]{10}$/);
  });
});
