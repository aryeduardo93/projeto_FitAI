create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  name text not null check (char_length(trim(name)) between 2 and 120),
  age smallint not null check (age between 13 and 120),
  weight_kg numeric(5, 2) not null check (weight_kg > 0 and weight_kg <= 500),
  height_cm smallint not null check (height_cm between 80 and 250),
  goal text not null check (
    goal in ('lose_weight', 'gain_muscle', 'conditioning')
  ),
  training_days_per_week smallint not null check (
    training_days_per_week between 2 and 6
  ),
  created_at timestamptz not null default now()
);

create table public.plans (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete restrict,
  title text not null check (char_length(trim(title)) between 2 and 160),
  description text not null,
  duration_days smallint not null check (duration_days > 0),
  workouts jsonb not null check (
    jsonb_typeof(workouts) in ('array', 'object')
  ),
  is_active boolean not null default false,
  start_date date not null,
  created_at timestamptz not null default now(),
  constraint plans_id_user_id_unique unique (id, user_id)
);

create table public.checkins (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete restrict,
  plan_id bigint not null,
  day_number smallint not null check (day_number > 0),
  workout_completed jsonb not null check (
    jsonb_typeof(workout_completed) in ('array', 'object', 'string')
  ),
  completed_at timestamptz not null default now(),
  checkin_date date generated always as (
    (completed_at at time zone 'America/Sao_Paulo')::date
  ) stored,
  constraint checkins_plan_owner_fkey
    foreign key (plan_id, user_id)
    references public.plans (id, user_id)
    on delete restrict,
  constraint checkins_one_per_plan_per_day_unique
    unique (plan_id, checkin_date)
);

create index plans_user_id_idx on public.plans (user_id);
create index checkins_user_id_idx on public.checkins (user_id);
create index checkins_plan_owner_idx on public.checkins (plan_id, user_id);

alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.checkins enable row level security;

alter table public.profiles force row level security;
alter table public.plans force row level security;
alter table public.checkins force row level security;

create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "plans_select_own"
on public.plans
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "plans_insert_own"
on public.plans
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "plans_update_own"
on public.plans
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "checkins_select_own"
on public.checkins
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "checkins_insert_own"
on public.checkins
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "checkins_update_own"
on public.checkins
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

revoke all on table public.profiles from anon;
revoke all on table public.plans from anon;
revoke all on table public.checkins from anon;

revoke delete on table public.profiles from authenticated;
revoke delete on table public.plans from authenticated;
revoke delete on table public.checkins from authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.plans to authenticated;
grant select, insert, update on table public.checkins to authenticated;

grant usage, select on sequence public.plans_id_seq to authenticated;
grant usage, select on sequence public.checkins_id_seq to authenticated;
