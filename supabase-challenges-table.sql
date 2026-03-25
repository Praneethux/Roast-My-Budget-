-- Run this in the Supabase SQL editor to create/update the challenges table

create table if not exists challenges (
  id              uuid default uuid_generate_v4() primary key,
  creator_id      uuid references auth.users(id) on delete cascade,
  creator_score   integer default 0,
  creator_roast   text,
  challenger_id   uuid,
  challenger_score integer,
  challenger_roast text,
  status          text default 'pending',
  created_at      timestamptz default now()
);

alter table challenges enable row level security;

-- Anyone can read challenges (needed for sharing links)
create policy "Anyone can read challenges"
  on challenges for select using (true);

-- Creator can insert their own challenge
create policy "Creators can insert challenges"
  on challenges for insert
  with check (auth.uid() = creator_id);

-- Creator can update their own challenge (update score, roast, mark complete)
create policy "Creators can update their own challenges"
  on challenges for update
  using (auth.uid() = creator_id);

-- Any authenticated user can ACCEPT a pending challenge
-- (challenger_id is NULL until they accept; WITH CHECK ensures they can only set it to themselves)
create policy "Challengers can accept pending challenges"
  on challenges for update
  using (status = 'pending' and auth.uid() != creator_id and challenger_id is null)
  with check (auth.uid() = challenger_id);

-- Challengers can update THEIR OWN results after accepting
-- (e.g. submit their score and roast once status is no longer 'pending')
create policy "Challengers can submit their results"
  on challenges for update
  using (auth.uid() = challenger_id and status != 'pending')
  with check (auth.uid() = challenger_id);
