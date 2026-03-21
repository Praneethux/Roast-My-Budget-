-- Run this in Supabase SQL editor to create the challenges table
create table if not exists challenges (
  id uuid default uuid_generate_v4() primary key,
  creator_id uuid references auth.users(id) on delete cascade,
  creator_score integer default 0,
  creator_roast text,
  challenger_id uuid,
  challenger_score integer,
  challenger_roast text,
  status text default 'pending',
  created_at timestamptz default now()
);
alter table challenges enable row level security;
create policy "Anyone can read challenges" on challenges for select using (true);
create policy "Users manage own challenges" on challenges for all
  using (auth.uid() = creator_id or auth.uid() = challenger_id)
  with check (auth.uid() = creator_id or auth.uid() = challenger_id);
