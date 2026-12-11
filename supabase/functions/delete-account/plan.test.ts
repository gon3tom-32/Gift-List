import { describe, expect, it } from 'vitest';
import { emailMatches, planDeletion } from './plan.ts';

const owner = { user_id: 'a', role: 'owner', joined_at: '2026-01-01' };
const editor = { user_id: 'b', role: 'editor', joined_at: '2026-01-02' };

describe('planDeletion', () => {
  it('deletes the whole list when the only person leaves', () => {
    expect(planDeletion([owner], 'a')).toEqual({ kind: 'delete-list' });
  });
  it('hands the list to the partner when the owner leaves', () => {
    expect(planDeletion([owner, editor], 'a')).toEqual({ kind: 'promote', promoteUserId: 'b' });
  });
  it('lets an editor leave without changing the owner', () => {
    expect(planDeletion([owner, editor], 'b')).toEqual({ kind: 'leave' });
  });
  it('does not promote when another owner already exists', () => {
    const second = { user_id: 'c', role: 'owner', joined_at: '2026-01-03' };
    expect(planDeletion([owner, second], 'a')).toEqual({ kind: 'leave' });
  });
  it('promotes the longest-standing member first', () => {
    const late = { user_id: 'c', role: 'editor', joined_at: '2026-02-01' };
    expect(planDeletion([owner, late, editor], 'a')).toEqual({ kind: 'promote', promoteUserId: 'b' });
  });
  it('refuses someone who is not on the list', () => {
    expect(planDeletion([owner, editor], 'z')).toEqual({ kind: 'not-a-member' });
  });
});

describe('emailMatches', () => {
  it('ignores case and surrounding spaces', () => {
    expect(emailMatches('  Me@Example.com ', 'me@example.com')).toBe(true);
  });
  it('rejects a different or missing email', () => {
    expect(emailMatches('you@example.com', 'me@example.com')).toBe(false);
    expect(emailMatches('', 'me@example.com')).toBe(false);
    expect(emailMatches(undefined, 'me@example.com')).toBe(false);
    expect(emailMatches('me@example.com', null)).toBe(false);
  });
});
