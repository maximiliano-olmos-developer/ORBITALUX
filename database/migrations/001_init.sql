-- Orbital Intelligence: initial schema (Supabase / PostgreSQL 15+).
-- Assumes Supabase's `auth` schema (auth.users, auth.uid()) and roles authenticated / service_role.
-- Column names are English; mapping to the original spec is in database/README.md.

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  name        text check (char_length(name) <= 120),
  language    text not null default 'en' check (language in ('en', 'es')),
  status      text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
  created_at  timestamptz not null default now()
);

create table public.subscriptions (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null references public.profiles(id) on delete cascade,
  plan                      text not null check (plan in ('free', 'explorer', 'professional', 'enterprise')),
  status                    text not null check (status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete')),
  started_at                timestamptz not null default now(),
  ends_at                   timestamptz,
  payment_provider          text check (payment_provider in ('stripe')),
  provider_customer_id      text,
  provider_subscription_id  text unique,
  created_at                timestamptz not null default now()
);
create index subscriptions_user_idx on public.subscriptions (user_id);

create table public.research (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 200),
  description  text not null default '' check (char_length(description) <= 2000),
  sources      jsonb not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array'),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index research_user_idx on public.research (user_id, created_at desc);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 200),
  content     jsonb not null,
  format      text not null check (format in ('pdf', 'csv', 'json')),
  created_at  timestamptz not null default now()
);
create index reports_user_idx on public.reports (user_id, created_at desc);

create table public.favorites (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  item_key    text not null check (char_length(item_key) between 1 and 200),
  item        jsonb not null,
  category    text not null check (category in ('research', 'mission', 'earth')),
  created_at  timestamptz not null default now(),
  unique (user_id, item_key)
);

create table public.ai_usage (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  input_tokens   integer not null check (input_tokens >= 0),
  output_tokens  integer not null check (output_tokens >= 0),
  model          text not null,
  used_on        date not null default ((now() at time zone 'utc')::date),
  created_at     timestamptz not null default now()
);
create index ai_usage_user_day_idx on public.ai_usage (user_id, used_on);
create index ai_usage_day_idx on public.ai_usage (used_on);

-- Create a profile whenever an auth user is created.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, coalesce(new.email, '')) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security: each user can only touch their own rows.
alter table public.profiles      enable row level security;
alter table public.subscriptions enable row level security;
alter table public.research      enable row level security;
alter table public.reports       enable row level security;
alter table public.favorites     enable row level security;
alter table public.ai_usage      enable row level security;

create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- Read-only for users: plans are written only by the backend / payment webhooks (service role).
create policy subscriptions_select on public.subscriptions for select to authenticated using (user_id = auth.uid());
create policy ai_usage_select on public.ai_usage for select to authenticated using (user_id = auth.uid());

create policy research_all on public.research  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy reports_all on public.reports    for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy favorites_all on public.favorites for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Table privileges (defence in depth on top of RLS).
revoke all on public.profiles, public.subscriptions, public.research, public.reports, public.favorites, public.ai_usage from anon, authenticated;
grant select on public.profiles, public.subscriptions, public.ai_usage to authenticated;
grant update (name, language) on public.profiles to authenticated;   -- users cannot change status
grant select, insert, update, delete on public.research, public.reports, public.favorites to authenticated;
