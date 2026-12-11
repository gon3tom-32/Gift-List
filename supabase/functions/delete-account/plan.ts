// Decisions for the delete-account request. Pure, so they can be tested.

export interface MemberRow {
  user_id: string;
  role: string;
  joined_at?: string | null;
}

export type DeletionPlan =
  /** an editor leaves; the list stays with the others */
  | { kind: 'leave' }
  /** the owner leaves; this person becomes the owner and keeps the list */
  | { kind: 'promote'; promoteUserId: string }
  /** the only person leaves, so the whole list is deleted */
  | { kind: 'delete-list' }
  | { kind: 'not-a-member' };

export function planDeletion(members: MemberRow[], me: string): DeletionPlan {
  const mine = members.find((m) => m.user_id === me);
  if (!mine) return { kind: 'not-a-member' };
  const others = members
    .filter((m) => m.user_id !== me)
    .sort((a, b) => (a.joined_at ?? '').localeCompare(b.joined_at ?? ''));
  if (others.length === 0) return { kind: 'delete-list' };
  if (mine.role === 'owner' && !others.some((m) => m.role === 'owner')) {
    return { kind: 'promote', promoteUserId: others[0].user_id };
  }
  return { kind: 'leave' };
}

/** The typed email must match the login's email (ignoring case and spaces around it). */
export function emailMatches(typed: unknown, actual: string | null | undefined): boolean {
  if (typeof typed !== 'string' || !actual) return false;
  return typed.trim().toLowerCase() === actual.trim().toLowerCase();
}
