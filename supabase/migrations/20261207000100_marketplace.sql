-- NationalParkDiscounts.com marketplace schema (whole MVP).
-- Design: docs/superpowers/specs/2026-12-07-nationalparkdiscounts-mvp-design.md §6
-- Money is always integer cents. IDs are UUIDs; slugs are for URLs only.
-- Assumes Supabase (auth schema, anon/authenticated roles); tests/db/auth-stub.sql provides them elsewhere.

create type merchant_status as enum ('applied', 'approved', 'suspended');
create type deal_status as enum ('draft', 'pending_approval', 'active', 'paused', 'expired');
create type revision_status as enum ('pending', 'approved', 'rejected');
create type member_role as enum ('owner', 'staff');
create type order_status as enum ('pending', 'paid', 'partially_refunded', 'refunded', 'disputed');
create type voucher_status as enum ('issued', 'redeemed', 'refunded', 'void');

create domain slug as text check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
create domain cents as integer check (value >= 0);

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ───────────────────────── Places and categories ─────────────────────────

create table park (
  id uuid primary key default gen_random_uuid(),
  slug slug not null unique,                 -- shared with NationalParkSummerCamp.com
  name text not null,
  states text[] not null,
  region text not null,
  blurb text not null,
  intro text,
  hero_photo text,                           -- key in data/photos.json
  launched boolean not null default false,
  created_at timestamptz not null default now()
);

create table town (
  id uuid primary key default gen_random_uuid(),
  slug slug not null unique,                 -- name plus state, e.g. cody-wy
  name text not null,
  state char(2) not null,
  intro text,
  hero_photo text,
  launched boolean not null default false,
  created_at timestamptz not null default now()
);

create table park_town (
  park_id uuid not null references park(id) on delete cascade,
  town_id uuid not null references town(id) on delete cascade,
  entrance text,                             -- e.g. 'West Entrance'
  miles_to_entrance numeric(5,1),
  primary key (park_id, town_id)
);

create table category (
  id uuid primary key default gen_random_uuid(),
  slug slug not null unique,
  name text not null,
  description text,
  sort_order integer not null
);

-- ───────────────────────── Businesses ─────────────────────────

create table merchant (
  id uuid primary key default gen_random_uuid(),
  slug slug not null unique,
  name text not null,
  description text,
  phone text,
  email text,
  website text,
  status merchant_status not null default 'applied',
  stripe_account_id text unique,
  commission_bps integer check (commission_bps between 0 and 10000),   -- null = platform default
  is_sample boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger merchant_touch before update on merchant for each row execute function touch_updated_at();

create table merchant_location (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchant(id) on delete cascade,
  label text,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state char(2) not null,
  postal_code text not null,
  town_id uuid references town(id),
  lat numeric(9,6),
  lng numeric(9,6),
  phone text
);

create table merchant_member (
  merchant_id uuid not null references merchant(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role member_role not null,
  created_at timestamptz not null default now(),
  primary key (merchant_id, user_id)
);

create table app_admin (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Deals ─────────────────────────

create table deal (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchant(id),
  slug slug not null unique,
  title text not null,
  summary text not null,
  category_id uuid not null references category(id),
  status deal_status not null default 'draft',
  description text not null default '',
  included text[] not null default '{}',
  not_included text[] not null default '{}',
  good_for text,
  duration text,
  practical_info text,
  restrictions text[] not null default '{}',
  cancellation_policy text,
  redemption_instructions text,
  scheduling_required boolean not null default false,
  scheduling_instructions text,
  sale_starts_at timestamptz not null,
  sale_ends_at timestamptz not null,
  valid_from date not null,
  valid_until date not null,
  blackout_dates text,
  max_per_order integer not null default 10 check (max_per_order > 0),
  max_per_customer integer check (max_per_customer > 0),
  featured_rank integer,
  is_sample boolean not null default false,
  submitted_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sale_ends_at > sale_starts_at),
  check (valid_until >= valid_from)
);
create index deal_merchant_idx on deal(merchant_id);
create index deal_category_idx on deal(category_id);
create trigger deal_touch before update on deal for each row execute function touch_updated_at();

create table deal_location (
  deal_id uuid not null references deal(id) on delete cascade,
  location_id uuid not null references merchant_location(id) on delete cascade,
  primary key (deal_id, location_id)
);
create table deal_park (
  deal_id uuid not null references deal(id) on delete cascade,
  park_id uuid not null references park(id) on delete cascade,
  primary key (deal_id, park_id)
);
create table deal_town (
  deal_id uuid not null references deal(id) on delete cascade,
  town_id uuid not null references town(id) on delete cascade,
  primary key (deal_id, town_id)
);

create table deal_image (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deal(id) on delete cascade,
  photo text not null,                       -- key in data/photos.json, or a storage path
  alt text not null,
  credit text not null,
  license text,
  source_url text,
  rights_confirmed_by uuid references auth.users(id),
  rights_confirmed_at timestamptz,
  sort_order integer not null default 0
);

create table deal_option (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deal(id) on delete cascade,
  label text not null,
  sort_order integer not null default 0,
  regular_price_cents integer not null check (regular_price_cents > 0),
  deal_price_cents integer not null check (deal_price_cents > 0),
  inventory_cap integer check (inventory_cap >= 0),
  sold_count integer not null default 0 check (sold_count >= 0),
  active boolean not null default true,
  check (regular_price_cents > deal_price_cents),
  check (inventory_cap is null or sold_count <= inventory_cap)
);
create index deal_option_deal_idx on deal_option(deal_id);

-- An edit to a live deal waits here for approval; purchased terms live in order_line.terms_snapshot.
create table deal_revision (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deal(id) on delete cascade,
  proposed jsonb not null,
  status revision_status not null default 'pending',
  submitted_by uuid references auth.users(id),
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  note text
);

-- ───────────────────────── Customers and orders ─────────────────────────

create table customer (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customer(id),
  public_ref text not null unique,
  status order_status not null default 'pending',
  subtotal_cents cents not null,
  tax_cents cents not null default 0,
  total_cents cents not null,
  currency char(3) not null default 'usd',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table order_line (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  deal_id uuid not null references deal(id),
  deal_option_id uuid not null references deal_option(id),
  merchant_id uuid not null references merchant(id),
  quantity integer not null check (quantity > 0),
  unit_price_cents cents not null,
  regular_price_cents cents not null,
  commission_bps integer not null check (commission_bps between 0 and 10000),
  commission_per_unit_cents cents not null,
  merchant_net_per_unit_cents cents not null,
  terms_snapshot jsonb not null,
  created_at timestamptz not null default now(),
  check (commission_per_unit_cents + merchant_net_per_unit_cents = unit_price_cents)
);

create table inventory_hold (
  id uuid primary key default gen_random_uuid(),
  deal_option_id uuid not null references deal_option(id),
  quantity integer not null check (quantity > 0),
  checkout_session_id text unique,
  expires_at timestamptz not null,
  released_at timestamptz,
  converted_at timestamptz,
  created_at timestamptz not null default now()
);

create table payment (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  stripe_charge_id text unique,
  amount_cents cents not null,
  fee_cents cents,
  status text not null,
  created_at timestamptz not null default now()
);

create table voucher (
  id uuid primary key default gen_random_uuid(),
  order_line_id uuid not null references order_line(id),
  unit_number integer not null check (unit_number > 0),
  code text not null unique,                 -- human code, e.g. NPD-7K3Q-M9XD
  token text not null unique,                -- opaque, 128-bit random, used in QR links
  status voucher_status not null default 'issued',
  valid_from date not null,
  valid_until date not null,
  promo_value_expires_on date,
  created_at timestamptz not null default now(),
  unique (order_line_id, unit_number)
);

create table redemption (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null unique references voucher(id),
  merchant_id uuid not null references merchant(id),
  redeemed_by uuid references auth.users(id),
  redeemed_at timestamptz not null default now(),
  note text
);

create table refund (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  voucher_id uuid references voucher(id),
  amount_cents integer not null check (amount_cents > 0),
  reason text not null,
  stripe_refund_id text unique,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table dispute (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  stripe_dispute_id text not null unique,
  status text not null,
  amount_cents cents not null,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

-- ───────────────────────── Payouts ─────────────────────────

create table payout_batch (
  id uuid primary key default gen_random_uuid(),
  run_at timestamptz not null default now(),
  status text not null
);

-- One Stripe transfer per order line per batch; transfer_voucher says which redeemed vouchers it pays for.
create table transfer (
  id uuid primary key default gen_random_uuid(),
  payout_batch_id uuid references payout_batch(id),
  merchant_id uuid not null references merchant(id),
  order_line_id uuid not null references order_line(id),
  amount_cents integer not null check (amount_cents > 0),
  reversed_cents cents not null default 0,
  stripe_transfer_id text unique,
  status text not null,
  created_at timestamptz not null default now()
);
create table transfer_voucher (
  transfer_id uuid not null references transfer(id),
  voucher_id uuid not null unique references voucher(id),
  primary key (transfer_id, voucher_id)
);

-- ───────────────────────── Operations ─────────────────────────

create table notification (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  kind text not null,
  recipient text not null,
  payload jsonb not null default '{}',
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table audit_event (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create table stripe_event (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

create table email_subscriber (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  destination text,                          -- park or town slug, or null for everywhere
  consented_at timestamptz not null,
  source text,
  created_at timestamptz not null default now()
);
create unique index email_subscriber_unique on email_subscriber (lower(email), coalesce(destination, ''));

-- First-party analytics: deal views, checkout starts, purchases. No personal data.
create table site_event (
  id bigint generated always as identity primary key,
  kind text not null,
  deal_id uuid references deal(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Published deals ─────────────────────────

-- What the public may see listed: active, on sale now, from an approved business.
create view published_deal with (security_invoker = true) as
  select d.*
  from deal d
  join merchant m on m.id = d.merchant_id
  where d.status = 'active'
    and m.status = 'approved'
    and now() >= d.sale_starts_at
    and now() < d.sale_ends_at;

-- ───────────────────────── Access ─────────────────────────
-- Server code connects as the database owner. These rules govern the Supabase
-- anon/authenticated roles, so the browser can never read more than this.

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;

grant select on park, town, park_town, category, published_deal to anon, authenticated;
grant select on deal, deal_option, deal_image, deal_park, deal_town, deal_location, merchant_location to anon, authenticated;
grant select (id, slug, name, description, phone, website, status, is_sample) on merchant to anon, authenticated;

create policy public_read on park for select to anon, authenticated using (true);
create policy public_read on town for select to anon, authenticated using (true);
create policy public_read on park_town for select to anon, authenticated using (true);
create policy public_read on category for select to anon, authenticated using (true);
create policy public_read on merchant for select to anon, authenticated using (status = 'approved');
create policy public_read on merchant_location for select to anon, authenticated
  using (exists (select 1 from merchant m where m.id = merchant_id and m.status = 'approved'));
-- Ended and paused deals stay visible so their links explain what happened.
create policy public_read on deal for select to anon, authenticated
  using (status in ('active', 'paused', 'expired')
         and exists (select 1 from merchant m where m.id = merchant_id and m.status = 'approved'));
create policy public_read on deal_option for select to anon, authenticated
  using (exists (select 1 from deal d where d.id = deal_id));
create policy public_read on deal_image for select to anon, authenticated
  using (exists (select 1 from deal d where d.id = deal_id));
create policy public_read on deal_park for select to anon, authenticated
  using (exists (select 1 from deal d where d.id = deal_id));
create policy public_read on deal_town for select to anon, authenticated
  using (exists (select 1 from deal d where d.id = deal_id));
create policy public_read on deal_location for select to anon, authenticated
  using (exists (select 1 from deal d where d.id = deal_id));
