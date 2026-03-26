-- Friend Savings Challenges table
-- Run this in the Supabase SQL Editor

create table if not exists friend_savings_challenges (
  id            uuid default uuid_generate_v4() primary key,
  share_token   text unique not null,
  creator_id    uuid references auth.users(id) on delete cascade not null,
  challenger_id uuid references auth.users(id) on delete set null,
  goal_name     text not null,
  target_amount numeric(10,2) not null,
  deadline      date not null,
  creator_saved    numeric(10,2) default 0,
  challenger_saved numeric(10,2) default 0,
  status        text default 'pending' check (status in ('pending','active','complete')),
  created_at    timestamptz default now()
);

alter table friend_savings_challenges enable row level security;

-- Anyone can read (needed for share links)
create policy "Anyone can view friend savings challenges"
  on friend_savings_challenges for select using (true);

-- Creator can insert their own challenge
create policy "Creators can insert friend savings challenges"
  on friend_savings_challenges for insert
  with check (auth.uid() = creator_id);

-- Creator can update their own saved amount
create policy "Creators can update their saved amount"
  on friend_savings_challenges for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

-- Any authenticated user can accept (join) a pending challenge where challenger_id is null
create policy "Anyone can accept a pending friend savings challenge"
  on friend_savings_challenges for update
  using (
    status = 'pending'
    and auth.uid() != creator_id
    and challenger_id is null
  )
  with check (auth.uid() = challenger_id);

-- Challenger can update their own saved amount after joining
create policy "Challengers can update their saved amount"
  on friend_savings_challenges for update
  using (auth.uid() = challenger_id and status = 'active')
  with check (auth.uid() = challenger_id);
