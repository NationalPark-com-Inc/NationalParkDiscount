-- NationalParkDiscount.com: first database schema (Supabase / Postgres).
-- Run in the Supabase SQL editor or with `supabase db push`.

create table towns (
  id text primary key,                 -- 'west-yellowstone'
  name text not null,
  state text not null check (state in ('MT', 'WY', 'ID')),
  entrance text not null,
  live boolean not null default false
);

create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  town_id text not null references towns(id),
  website text,
  contact_name text not null,
  email text not null,
  phone text,
  email_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create type deal_status as enum ('pending', 'live', 'paused', 'rejected');

create table deals (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  town_id text not null references towns(id),
  category text not null,
  badge text not null,
  title text not null,
  terms text,
  max_discount text,
  blackout text,
  valid_from date,
  valid_to date,
  status deal_status not null default 'pending',
  featured_until timestamptz,          -- paid featured spot ends here
  created_at timestamptz not null default now()
);

-- Raw sign-ups from the public form, reviewed before becoming a business + deal.
create table deal_submissions (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  town_id text not null references towns(id),
  category text not null,
  website text,
  badge text not null,
  title text not null,
  max_discount text,
  blackout text,
  terms text,
  valid_from date,
  valid_to date,
  featured_plan text,                  -- '1 week' | '2 weeks' | '1 month' | null
  contact_name text not null,
  phone text,
  email text not null,
  reviewed boolean not null default false,
  created_at timestamptz not null default now()
);

create table passes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  plan text not null check (plan in ('3-day', '7-day')),
  stripe_session_id text unique,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table redemptions (
  id uuid primary key default gen_random_uuid(),
  pass_id uuid not null references passes(id) on delete cascade,
  deal_id uuid not null references deals(id) on delete cascade,
  redemption_code text not null,       -- the 6-digit ID shown on the coupon
  redeemed_at timestamptz not null default now(),
  confirmed_by_staff_at timestamptz,
  unique (pass_id, deal_id)            -- one use of each deal per pass
);

create table deal_views (
  deal_id uuid not null references deals(id) on delete cascade,
  day date not null default current_date,
  views integer not null default 0,
  primary key (deal_id, day)
);

-- Public can read towns and live deals; everything else goes through the server.
alter table towns enable row level security;
alter table businesses enable row level security;
alter table deals enable row level security;
alter table deal_submissions enable row level security;
alter table passes enable row level security;
alter table redemptions enable row level security;
alter table deal_views enable row level security;

create policy "towns are public" on towns for select using (true);
create policy "live deals are public" on deals for select using (status = 'live');

insert into towns (id, name, state, entrance, live) values
  ('west-yellowstone', 'West Yellowstone', 'MT', 'West Entrance', true),
  ('gardiner', 'Gardiner', 'MT', 'North Entrance', true),
  ('jackson', 'Jackson Hole', 'WY', 'South Entrance', true),
  ('red-lodge', 'Red Lodge', 'MT', 'Northeast Entrance', false),
  ('cody', 'Cody', 'WY', 'East Entrance', false),
  ('cooke-city', 'Cooke City', 'MT', 'Northeast Entrance', false),
  ('island-park', 'Island Park', 'ID', 'West Entrance', false);
