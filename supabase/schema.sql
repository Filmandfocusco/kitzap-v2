create extension if not exists "pgcrypto";

create table if not exists shows (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  venue text,
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now()
);

create table if not exists show_members (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references shows(id) on delete cascade,
  user_id uuid not null,
  role text not null,
  created_at timestamptz not null default now(),
  unique (show_id, user_id)
);

create table if not exists kits (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references shows(id) on delete cascade,
  name text not null,
  description text,
  photo_path text,
  created_at timestamptz not null default now()
);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references shows(id) on delete cascade,
  kit_id uuid references kits(id) on delete set null,
  name text not null,
  description text,
  quantity integer not null default 1,
  status text not null default 'IN',
  photo_path text,
  created_at timestamptz not null default now()
);

create table if not exists item_barcodes (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id) on delete cascade,
  type text not null, -- IN, OUT, TRANSFER, RETURN, DAMAGE, MISSING
  from_location text,
  to_location text,
  notes text,
  created_at timestamptz not null default now()
);
