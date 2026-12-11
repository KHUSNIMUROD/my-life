-- MY LIFE: Supabase bazasi sxemasi. Supabase → SQL Editor’da bir marta ishga tushiring.
create table if not exists public.items (
  user_id    uuid    not null default auth.uid() references auth.users(id) on delete cascade,
  id         text    not null,
  kind       text    not null check (kind in ('plan','task','place','meta')),
  data       jsonb   not null default '{}'::jsonb,
  updated    bigint  not null,              -- mijoz vaqti (ms), "oxirgi yozuv yutadi"
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists items_user_synced on public.items (user_id, synced_at);

-- synced_at har o‘zgarishda server vaqti bilan yangilanadi (inkremental sinxron uchun)
create or replace function public.items_touch() returns trigger language plpgsql as $$
begin new.synced_at := clock_timestamp(); return new; end $$;
drop trigger if exists items_touch on public.items;
create trigger items_touch before insert or update on public.items for each row execute function public.items_touch();

-- Xavfsizlik: har bir foydalanuvchi faqat o‘z yozuvlarini ko‘radi va o‘zgartiradi
alter table public.items enable row level security;
drop policy if exists "own select" on public.items;
drop policy if exists "own insert" on public.items;
drop policy if exists "own update" on public.items;
drop policy if exists "own delete" on public.items;
create policy "own select" on public.items for select using (auth.uid() = user_id);
create policy "own insert" on public.items for insert with check (auth.uid() = user_id);
create policy "own update" on public.items for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own delete" on public.items for delete using (auth.uid() = user_id);

-- Kirgan foydalanuvchilarga jadvaldan foydalanish huquqi (RLS baribir faqat o‘z yozuvlarini ko‘rsatadi)
grant select, insert, update, delete on public.items to authenticated;
revoke all on public.items from anon;
