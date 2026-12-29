-- LearnQuest Amplify Gen 3 Postgres schema (active tables only).
-- Every table lives in public, enforces RLS with (select auth.uid()), and grants
-- access ONLY to the authenticated role (no anonymous access to learner data).

-- 1. Learner profile (one row per authenticated user)
create table public.student_profiles (
  id                 bigint generated always as identity primary key,
  owner_id           text not null default auth.uid() references auth."user"(id) on delete cascade,
  display_name       text not null,
  grade              integer not null default 7 check (grade >= 1 and grade <= 12),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'sw')),
  total_xp           integer not null default 0,
  updated_at         timestamptz not null default now(),
  unique (owner_id)
);

create index student_profiles_owner_idx on public.student_profiles (owner_id);
alter table public.student_profiles enable row level security;

create policy "student_profiles_select_own" on public.student_profiles for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "student_profiles_insert_own" on public.student_profiles for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "student_profiles_update_own" on public.student_profiles for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "student_profiles_delete_own" on public.student_profiles for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.student_profiles to authenticated;

-- 2. Player stats & equipped gear (one row per authenticated user)
create table public.players (
  id                 bigint generated always as identity primary key,
  owner_id           text not null default auth.uid() references auth."user"(id) on delete cascade,
  display_name       text not null,
  grade              integer not null default 7 check (grade >= 1 and grade <= 12),
  xp                 integer not null default 0,
  level              integer not null default 1,
  gems               integer not null default 0,
  stars              integer not null default 0,
  equipped_weapon_id text not null default 'wooden-sword',
  equipped_shield_id text not null default 'wisdom-shield',
  shield_level       integer not null default 1,
  updated_at         timestamptz not null default now(),
  unique (owner_id)
);

create index players_owner_idx on public.players (owner_id);
alter table public.players enable row level security;

create policy "players_select_own" on public.players for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "players_insert_own" on public.players for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "players_update_own" on public.players for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "players_delete_own" on public.players for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.players to authenticated;

-- 3. Completed lesson/quest progress events (idempotent via unique owner_id + event_id)
create table public.progress_events (
  id              bigint generated always as identity primary key,
  owner_id        text not null default auth.uid() references auth."user"(id) on delete cascade,
  event_id        text not null,
  subject_id      text not null,
  island_id       text not null,
  lesson_id       text,
  xp_earned       integer not null default 0,
  score           integer,
  completed_at    timestamptz not null,
  client_sequence integer,
  unique (owner_id, event_id)
);

create index progress_events_owner_idx on public.progress_events (owner_id);
alter table public.progress_events enable row level security;

create policy "progress_events_select_own" on public.progress_events for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "progress_events_insert_own" on public.progress_events for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "progress_events_update_own" on public.progress_events for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "progress_events_delete_own" on public.progress_events for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.progress_events to authenticated;

-- 4. Per-island progress (unique owner_id + island_id prevents duplicates)
create table public.island_progress (
  id            bigint generated always as identity primary key,
  owner_id      text not null default auth.uid() references auth."user"(id) on delete cascade,
  island_id     text not null,
  subject_id    text not null,
  stars_earned  integer not null default 0,
  boss_defeated boolean not null default false,
  completed_at  timestamptz,
  unique (owner_id, island_id)
);

create index island_progress_owner_idx on public.island_progress (owner_id);
alter table public.island_progress enable row level security;

create policy "island_progress_select_own" on public.island_progress for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "island_progress_insert_own" on public.island_progress for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "island_progress_update_own" on public.island_progress for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "island_progress_delete_own" on public.island_progress for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.island_progress to authenticated;

-- 5. Student mastery per objective (unique owner_id + objective_id prevents duplicates on sync)
create table public.student_mastery (
  id                 bigint generated always as identity primary key,
  owner_id           text not null default auth.uid() references auth."user"(id) on delete cascade,
  objective_id       text not null,
  subject_id         text not null,
  island_id          text not null,
  topic              text not null,
  mastery_score      integer not null default 0,
  highest_difficulty integer not null default 1,
  hints_used         integer not null default 0,
  misconceptions     jsonb not null default '[]'::jsonb,
  status             text not null default 'developing',
  boss_defeated      boolean not null default false,
  last_practiced_at  timestamptz not null default now(),
  unique (owner_id, objective_id)
);

create index student_mastery_owner_idx on public.student_mastery (owner_id);
alter table public.student_mastery enable row level security;

create policy "student_mastery_select_own" on public.student_mastery for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "student_mastery_insert_own" on public.student_mastery for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "student_mastery_update_own" on public.student_mastery for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "student_mastery_delete_own" on public.student_mastery for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.student_mastery to authenticated;

-- 6. Kito tutor per-user daily usage counter (for server-side cost protection)
create table public.kito_daily_usage (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  usage_date date not null default current_date,
  call_count integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (owner_id, usage_date)
);

create index kito_daily_usage_owner_idx on public.kito_daily_usage (owner_id);
alter table public.kito_daily_usage enable row level security;

create policy "kito_daily_usage_select_own" on public.kito_daily_usage for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "kito_daily_usage_insert_own" on public.kito_daily_usage for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "kito_daily_usage_update_own" on public.kito_daily_usage for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

grant select, insert, update on public.kito_daily_usage to authenticated;
