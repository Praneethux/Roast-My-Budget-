-- Push subscriptions for web push notifications
create table if not exists push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  notify_daily        boolean not null default true,
  notify_transactions boolean not null default true,
  notify_challenges   boolean not null default true,
  notify_weekly       boolean not null default true,
  created_at  timestamptz default now()
);

alter table push_subscriptions enable row level security;

-- Users can manage their own subscriptions
create policy "users manage own push subs"
  on push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Service role can read all (for server-side sending)
create policy "service role read all"
  on push_subscriptions for select
  using (auth.role() = 'service_role');
