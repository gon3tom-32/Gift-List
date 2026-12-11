-- Gift-List: let a login be deleted without losing the partner's list.
-- Gifts remember who added them (created_by, updated_by). When that login is deleted the
-- gift stays and the field is cleared. Safe to re-run.

alter table gifts alter column created_by drop not null;

alter table gifts drop constraint if exists gifts_created_by_fkey;
alter table gifts
  add constraint gifts_created_by_fkey foreign key (created_by) references auth.users(id) on delete set null;

alter table gifts drop constraint if exists gifts_updated_by_fkey;
alter table gifts
  add constraint gifts_updated_by_fkey foreign key (updated_by) references auth.users(id) on delete set null;

-- A signed-in person still can't change who added a gift. The system's "that login was deleted"
-- update runs with nobody signed in, so it is allowed to clear it.
create or replace function gifts_before_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    -- Signed-in users can't claim someone else created the gift.
    new.created_by := coalesce(auth.uid(), new.created_by);
    new.created_at := now();
  else
    if auth.uid() is not null then
      new.created_by := old.created_by;
    end if;
    new.created_at := old.created_at;
  end if;

  if new.assigned_to is not null and not exists (
    select 1 from household_members
    where household_id = new.household_id and user_id = new.assigned_to
  ) then
    raise exception 'The assigned buyer must be in this household';
  end if;

  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;
