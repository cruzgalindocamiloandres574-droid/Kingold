

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text not null unique,
  status text not null,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The legacy 002_subscriptions migration or the initial schema may have
-- created this table already. CREATE TABLE IF NOT EXISTS does not add
-- columns to an existing table, so explicitly reconcile updated_at.
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

create index if not exists subscriptions_user_id_created_at_idx
  on public.subscriptions(user_id, created_at desc);
alter table public.subscriptions enable row level security;
drop policy if exists "Users can read their own subscriptions" on public.subscriptions;
create policy "Users can read their own subscriptions"
  on public.subscriptions for select
  to authenticated
  using (auth.uid() = user_id);
