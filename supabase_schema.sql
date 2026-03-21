-- ============================================
-- ROAST MY BUDGET - Supabase Schema
-- Run this in Supabase SQL Editor
-- ============================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
-- TRANSACTIONS TABLE
-- ============================================
create table if not exists transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  category text not null,
  amount numeric(10,2) not null,
  mood text not null,
  note text,
  created_at timestamptz default now()
);

alter table transactions enable row level security;

create policy "Users can manage their own transactions"
  on transactions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================
-- ROAST HISTORY TABLE
-- ============================================
create table if not exists roast_history (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  roast_text text not null,
  tone_mode text not null,
  total_spend numeric(10,2),
  created_at timestamptz default now()
);

alter table roast_history enable row level security;

create policy "Users can manage their own roasts"
  on roast_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
create table if not exists notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  message text not null,
  type text default 'roast',
  read boolean default false,
  created_at timestamptz default now()
);

alter table notifications enable row level security;

create policy "Users can manage their own notifications"
  on notifications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================
-- AUTO-NOTIFY on new roast (Postgres trigger)
-- ============================================
create or replace function notify_on_roast()
returns trigger as $$
begin
  insert into notifications (user_id, message, type)
  values (
    NEW.user_id,
    '🔥 New roast generated! Total spend: $' || NEW.total_spend,
    'roast'
  );
  return NEW;
end;
$$ language plpgsql security definer;

create trigger on_roast_created
  after insert on roast_history
  for each row execute procedure notify_on_roast();
