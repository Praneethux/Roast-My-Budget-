-- ============================================
-- GAMIFICATION SCHEMA - Run in Supabase SQL Editor
-- ============================================

-- Savings Challenges
create table if not exists savings_challenges (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  goal_amount numeric(10,2) not null,
  saved_amount numeric(10,2) default 0,
  deadline date,
  completed boolean default false,
  created_at timestamptz default now()
);
alter table savings_challenges enable row level security;
create policy "Users manage own challenges"
  on savings_challenges for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Badges
create table if not exists badges (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  badge_key text not null,
  badge_name text not null,
  badge_emoji text not null,
  earned_at timestamptz default now(),
  unique(user_id, badge_key)
);
alter table badges enable row level security;
create policy "Users manage own badges"
  on badges for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Weekly Scores
create table if not exists weekly_scores (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  week_start date not null,
  score integer not null,
  total_spend numeric(10,2),
  top_mood text,
  created_at timestamptz default now(),
  unique(user_id, week_start)
);
alter table weekly_scores enable row level security;
create policy "Users manage own scores"
  on weekly_scores for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Enable realtime
alter publication supabase_realtime add table badges;
alter publication supabase_realtime add table savings_challenges;
alter publication supabase_realtime add table weekly_scores;
