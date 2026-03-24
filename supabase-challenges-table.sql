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

-- Anyone can read challenges (needed for sharing links)
create policy "Anyone can read challenges"
  on challenges for select using (true);

-- Creator can insert their own challenge
create policy "Creators can insert challenges"
  on challenges for insert
  with check (auth.uid() = creator_id);

-- Creator can update their own challenge
create policy "Creators can update their challenges"
  on challenges for update
  using (auth.uid() = creator_id);

-- Any authenticated user can accept a pending challenge
-- (challenger_id is NULL until they accept, so we allow update on status='pending')
create policy "Challengers can accept pending challenges"
  on challenges for update
  using (status = 'pending' and auth.uid() != creator_id)
  with check (auth.uid() = challenger_id);
