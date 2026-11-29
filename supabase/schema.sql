-- Mortal Russia: схема Supabase. Выполни целиком в SQL Editor (Dashboard -> SQL Editor).
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  nick        text        not null default 'Воин' check (char_length(nick) between 1 and 16),
  plums       integer     not null default 150 check (plums >= 0),
  owned       text[]      not null default '{rurik}',
  progress    integer     not null default 0 check (progress between 0 and 200),
  cleared     text[]      not null default '{}',
  cos         jsonb       not null default '{"frames":["f0"],"banners":["b0"],"titles":["t0"]}',
  eq          jsonb       not null default '{"avatar":"rurik","frame":"f0","banner":"b0","title":"t0"}',
  wins        integer     not null default 0,
  losses      integer     not null default 0,
  ow          integer     not null default 0,
  ol          integer     not null default 0,
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- читать можно всем вошедшим (для таблицы лидеров; почты тут нет)
create policy "profiles read"   on public.profiles for select to authenticated using (true);
-- создавать и менять только свою строку
create policy "profiles insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create index if not exists profiles_ow_idx on public.profiles (ow desc);

-- Онлайн-бои идут через Supabase Realtime (Broadcast + Presence), таблицы для них не нужны.
-- В Dashboard -> Project Settings -> Realtime оставь включённым публичный доступ к каналам (по умолчанию так).
