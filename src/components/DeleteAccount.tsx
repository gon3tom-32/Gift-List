import { useEffect, useState } from 'react';
import { useApp } from '../lib/context';
import { canConfirmDelete, deleteMyAccount } from '../lib/account';
import { errorText, supabase } from '../lib/supabase';
import { TextField } from './Fields';

/** "Delete my account": says what will happen, then asks for the email typed out to confirm. */
export function DeleteAccount() {
  const { data, me, toast } = useApp();
  const [email, setEmail] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data: auth }) => setEmail(auth.user?.email ?? null));
  }, []);

  const partner = data.members.some((m) => m.user_id !== me);
  const ok = canConfirmDelete(typed, email);

  async function remove() {
    if (!email || !ok) return;
    setBusy(true);
    setError(null);
    try {
      await deleteMyAccount(email);
      toast('Your account was deleted.');
      // The app's sign-in listener sends the person back to the home page.
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <section className="section stack" aria-label="Delete my account">
      <h3 className="h4">Delete my account</h3>
      {partner ? (
        <p>
          Your partner keeps the list and becomes its owner. The gifts you added stay, shown as added by "Someone". Your
          login, name and phone notifications are removed for good.
        </p>
      ) : (
        <p>
          You are the only person on this list, so the whole list is deleted for good: every person, gift, picture and
          receipt.
        </p>
      )}
      <p className="muted small">This can't be undone. Download your list above first if you want a copy.</p>
      <TextField
        label={email ? `Type ${email} to confirm` : 'Type your email to confirm'}
        type="email"
        inputMode="email"
        autoComplete="off"
        value={typed}
        onChange={setTyped}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="btn danger armed" disabled={!ok || busy} onClick={() => void remove()}>
        {busy ? 'Deleting…' : 'Delete my account for good'}
      </button>
    </section>
  );
}
