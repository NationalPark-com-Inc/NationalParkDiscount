-- Phase 2: business applications, invites, payout status and review fields.

alter table merchant
  add column payout_status text not null default 'not_started'
    check (payout_status in ('not_started', 'pending', 'active', 'restricted')),
  add column application jsonb,
  add column rejected_reason text;

alter table deal
  add column rejected_reason text,
  add column reviewed_by uuid references auth.users(id);

-- An invitation to join a business, accepted when someone signs in with that email.
create table merchant_invite (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchant(id) on delete cascade,
  email text not null,
  role member_role not null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id)
);
create unique index merchant_invite_unique on merchant_invite (merchant_id, lower(email));
create index merchant_invite_email on merchant_invite (lower(email)) where accepted_at is null;

-- Makes a double-submitted application create one business.
create table merchant_application_key (
  idempotency_key text primary key,
  merchant_id uuid not null references merchant(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table merchant_invite enable row level security;
alter table merchant_application_key enable row level security;
revoke all on merchant_invite, merchant_application_key from anon, authenticated;
