# Delete my account

**What:** Settings, "Your data and account", has a "Delete my account" section. The person types their email to confirm, then taps "Delete my account for good".
- **Partner on the list:** the partner keeps the list and becomes its owner. The deleted person's gifts stay, shown as added by "Someone". Their login, display name and phone notifications go.
- **Only person on the list:** the whole list is deleted: people, gifts, pictures and receipts.
- Afterwards the app signs out. The same email can sign up again later as a brand-new list.

**How it works:** the app calls the `delete-account` Edge Function (`src/lib/account.ts`). The function needs the service role key, which exists only in Supabase's function environment. It checks the caller is signed in and that the typed email matches their login, then (`plan.ts` decides which case applies): promotes the partner if the owner leaves; or removes every file under `<household_id>/` in the private bucket and deletes the household (everything else cascades); and finally deletes the login. Migration `0011_account_deletion.sql` makes `gifts.created_by` and `updated_by` clear themselves when a login is deleted, and lets the "who added it" field be cleared only when nobody is signed in (so people still can't rewrite it).

**Code:** `supabase/functions/delete-account/` (index, plan, tests), `src/components/DeleteAccount.tsx`, `src/lib/account.ts` (+ test), `supabase/migrations/0011_account_deletion.sql`, tests in `supabase/tests/rls_test.sql`.

**Rules and pitfalls:**
- Deployed with `verify_jwt` off (browser preflight); the function does its own checks. Redeploy it after changing `supabase/functions/delete-account/`.
- Order matters: a failure before the last step leaves the person's login, so they can try again. If only the final login delete fails after an owner handed the list over, they remain an editor.
- Nothing is recoverable. The section suggests downloading the CSV first.
- A person with no partner who deletes their account takes the list with them; the app says so before they confirm.
