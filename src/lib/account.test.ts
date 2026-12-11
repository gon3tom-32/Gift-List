import { describe, expect, it } from 'vitest';
import { canConfirmDelete } from './account';

describe('canConfirmDelete', () => {
  it('needs the typed email to match, ignoring case and spaces', () => {
    expect(canConfirmDelete('  Me@Example.com ', 'me@example.com')).toBe(true);
    expect(canConfirmDelete('me@example.co', 'me@example.com')).toBe(false);
    expect(canConfirmDelete('', 'me@example.com')).toBe(false);
  });
  it('never matches when the login has no email', () => {
    expect(canConfirmDelete('', null)).toBe(false);
    expect(canConfirmDelete('anything', undefined)).toBe(false);
  });
});
