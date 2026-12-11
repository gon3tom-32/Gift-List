// Deleting your own account. The server does the work (it needs a key the app never holds).

import { supabase } from './supabase';

/** The delete button stays off until the typed email matches the login's email. */
export function canConfirmDelete(typed: string, email: string | null | undefined): boolean {
  return Boolean(email) && typed.trim().toLowerCase() === email!.trim().toLowerCase();
}

export async function deleteMyAccount(email: string): Promise<void> {
  const { data: auth } = await supabase.auth.getSession();
  const token = auth.session?.access_token;
  if (!token) throw new Error('Sign in first.');
  let res: Response;
  try {
    res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-account`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(body.error ?? 'Could not delete your account.');
  // The login no longer exists on the server, so only clear this phone's copy of the session.
  await supabase.auth.signOut({ scope: 'local' });
}
