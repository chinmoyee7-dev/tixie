create table public.tickets (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 52),
  note text not null default '' check (char_length(note) <= 90),
  location text not null check (char_length(btrim(location)) between 1 and 60),
  ticket_date date not null,
  mood text not null check (mood in ('Nostalgic', 'Romantic', 'Calm', 'Proud', 'Joyful')),
  theme text not null check (theme in ('auto', 'pink', 'blue', 'amber', 'purple', 'green')),
  seat text not null check (char_length(btrim(seat)) between 1 and 8),
  ticket_number text not null check (ticket_number ~ '^[A-Za-z0-9-]{1,20}$'),
  favorite boolean not null default false,
  photo_path text not null check (
    photo_path like owner_id::text || '/' || id::text || '/%'
    and char_length(photo_path) <= 160
    and split_part(photo_path, '/', 3) <> ''
    and split_part(photo_path, '/', 4) = ''
  ),
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create index tickets_owner_updated_at_idx on public.tickets (owner_id, updated_at desc, id);

alter table public.tickets enable row level security;
revoke all on public.tickets from public, anon, authenticated;
grant select, insert, update on public.tickets to authenticated;

create policy "Owners can read their tickets"
on public.tickets for select to authenticated
using (owner_id = (select auth.uid()));

create policy "Owners can create their tickets"
on public.tickets for insert to authenticated
with check (owner_id = (select auth.uid()));

create policy "Owners can update their tickets"
on public.tickets for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tixie-photos', 'tixie-photos', false, 20971520, array['image/*']);

create policy "Owners can read their ticket photos"
on storage.objects for select to authenticated
using (bucket_id = 'tixie-photos' and (storage.foldername(name))[1] = (select auth.uid()::text));

create policy "Owners can upload their ticket photos"
on storage.objects for insert to authenticated
with check (bucket_id = 'tixie-photos' and (storage.foldername(name))[1] = (select auth.uid()::text));

create policy "Owners can remove their ticket photos"
on storage.objects for delete to authenticated
using (bucket_id = 'tixie-photos' and (storage.foldername(name))[1] = (select auth.uid()::text));
