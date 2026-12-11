// Supabase Edge Function: a signed-in person deletes their own account.
//   POST /functions/v1/delete-account  { email }
//
// Needs the service role key (it deletes a login), which only exists in Supabase's own
// function environment, never in the app. Deployed with verify_jwt off so the browser's CORS
// preflight gets through; the checks below do the gatekeeping:
//   1. the caller is signed in
//   2. the typed email matches the caller's own login
// What happens (see plan.ts): the only person on a list deletes the whole list; an owner with a
// partner hands the list to them; an editor just leaves.

import { emailMatches, planDeletion, type MemberRow } from './plan.ts';

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST, OPTIONS',
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const BUCKET = 'gift-photos';
const KINDS = ['gifts', 'people', 'household', 'receipts'];

const admin = { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}`, 'content-type': 'application/json' };

async function caller(req: Request): Promise<{ id: string; email: string | null } | null> {
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { authorization: auth, apikey: ANON_KEY },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return null;
  const user = (await res.json()) as { id?: string; email?: string };
  return user.id ? { id: user.id, email: user.email ?? null } : null;
}

async function rest(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { ...admin, ...(init.headers as Record<string, string> | undefined) },
    signal: AbortSignal.timeout(8000),
  });
}

/** Removes every file under '<household_id>/' in the private photo bucket. */
async function deleteFiles(householdId: string): Promise<boolean> {
  for (const kind of KINDS) {
    for (let round = 0; round < 30; round++) {
      const listed = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${BUCKET}`, {
        method: 'POST',
        headers: admin,
        body: JSON.stringify({ prefix: `${householdId}/${kind}`, limit: 1000, offset: 0 }),
        signal: AbortSignal.timeout(8000),
      });
      if (!listed.ok) return false;
      const items = (await listed.json()) as { name: string; id: string | null }[];
      const files = items.filter((i) => i.id).map((i) => `${householdId}/${kind}/${i.name}`);
      if (files.length === 0) break;
      const removed = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}`, {
        method: 'DELETE',
        headers: admin,
        body: JSON.stringify({ prefixes: files }),
        signal: AbortSignal.timeout(15000),
      });
      if (!removed.ok) return false;
    }
  }
  return true;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return reply({ error: 'Use POST' }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return reply({ error: 'The server is not set up for this yet.' }, 500);

  try {
    const me = await caller(req);
    if (!me) return reply({ error: 'Sign in first.' }, 401);

    const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
    if (!emailMatches(body?.email, me.email)) {
      return reply({ error: 'That email does not match your account.' }, 400);
    }

    // Which list are they on, and who else is there?
    const mine = await rest(`household_members?user_id=eq.${me.id}&select=household_id`);
    if (!mine.ok) return reply({ error: 'Could not check your list.' }, 500);
    const mineRows = (await mine.json()) as { household_id: string }[];

    for (const { household_id } of mineRows) {
      const res = await rest(`household_members?household_id=eq.${household_id}&select=user_id,role,joined_at`);
      if (!res.ok) return reply({ error: 'Could not check your list.' }, 500);
      const plan = planDeletion((await res.json()) as MemberRow[], me.id);

      if (plan.kind === 'promote') {
        const promoted = await rest(
          `household_members?household_id=eq.${household_id}&user_id=eq.${plan.promoteUserId}`,
          { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ role: 'owner' }) },
        );
        if (!promoted.ok)
          return reply({ error: 'Could not hand your list to your partner. Nothing was deleted.' }, 500);
      } else if (plan.kind === 'delete-list') {
        if (!(await deleteFiles(household_id))) {
          return reply({ error: 'Could not remove your pictures. Nothing else was deleted; please try again.' }, 502);
        }
        const gone = await rest(`households?id=eq.${household_id}`, {
          method: 'DELETE',
          headers: { prefer: 'return=minimal' },
        });
        if (!gone.ok) return reply({ error: 'Could not delete your list. Please try again.' }, 500);
      }
    }

    // Finally the login itself (its membership and phone notifications go with it).
    const deleted = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${me.id}`, {
      method: 'DELETE',
      headers: admin,
      signal: AbortSignal.timeout(8000),
    });
    if (!deleted.ok) return reply({ error: 'Could not delete your login. Please try again.' }, 502);

    return reply({ ok: true });
  } catch {
    return reply({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
