create extension if not exists "pgcrypto";

create table if not exists shows (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  venue text,
  starts_on date,
  ends_on date,
  owner_user_id uuid,
  created_at timestamptz not null default now()
);

alter table shows add column if not exists owner_user_id uuid;
alter table shows add column if not exists starts_on date;
alter table shows add column if not exists ends_on date;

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
  dept text,
  description text,
  notes text,
  photo_path text,
  created_at timestamptz not null default now()
);

alter table kits add column if not exists dept text;
alter table kits add column if not exists notes text;

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references shows(id) on delete cascade,
  kit_id uuid references kits(id) on delete set null,
  name text not null,
  category text,
  barcode text,
  serial text,
  description text,
  quantity integer not null default 1,
  status text not null default 'IN',
  photo_url text,
  photo_path text,
  created_at timestamptz not null default now()
);

alter table items add column if not exists category text;
alter table items add column if not exists barcode text;
alter table items add column if not exists serial text;
alter table items add column if not exists photo_url text;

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
  created_by uuid,
  created_at timestamptz not null default now()
);

alter table movements add column if not exists created_by uuid;

create table if not exists ins_outs (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id) on delete cascade,
  show_id uuid not null references shows(id) on delete cascade,
  action text not null check (action in ('IN', 'OUT')),
  who text,
  "when" timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

alter table shows enable row level security;
alter table show_members enable row level security;
alter table kits enable row level security;
alter table items enable row level security;
alter table item_barcodes enable row level security;
alter table movements enable row level security;
alter table ins_outs enable row level security;

create or replace function is_show_member(target_show_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from show_members sm
    where sm.show_id = target_show_id
      and sm.user_id = auth.uid()
  )
  or exists (
    select 1
    from shows s
    where s.id = target_show_id
      and s.owner_user_id = auth.uid()
  );
$$;

create policy "shows are viewable by owner or member" on shows
for select
using (owner_user_id = auth.uid() or is_show_member(id));

create policy "shows are insertable by authenticated users" on shows
for insert
with check (auth.uid() is not null and owner_user_id = auth.uid());

create policy "shows are editable by owner" on shows
for update
using (owner_user_id = auth.uid())
with check (owner_user_id = auth.uid());

create policy "shows are deletable by owner" on shows
for delete
using (owner_user_id = auth.uid());

create policy "show_members are viewable by show members" on show_members
for select
using (is_show_member(show_id));

create policy "show_members are insertable by show owner" on show_members
for insert
with check (
  exists (
    select 1
    from shows s
    where s.id = show_id
      and s.owner_user_id = auth.uid()
  )
);

create policy "show_members are updatable by show owner" on show_members
for update
using (
  exists (
    select 1
    from shows s
    where s.id = show_id
      and s.owner_user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from shows s
    where s.id = show_id
      and s.owner_user_id = auth.uid()
  )
);

create policy "show_members are deletable by show owner" on show_members
for delete
using (
  exists (
    select 1
    from shows s
    where s.id = show_id
      and s.owner_user_id = auth.uid()
  )
);

create policy "kits are viewable by show members" on kits
for select
using (is_show_member(show_id));

create policy "kits are insertable by show members" on kits
for insert
with check (is_show_member(show_id));

create policy "kits are updatable by show members" on kits
for update
using (is_show_member(show_id))
with check (is_show_member(show_id));

create policy "kits are deletable by show members" on kits
for delete
using (is_show_member(show_id));

create policy "items are viewable by show members" on items
for select
using (is_show_member(show_id));

create policy "items are insertable by show members" on items
for insert
with check (is_show_member(show_id));

create policy "items are updatable by show members" on items
for update
using (is_show_member(show_id))
with check (is_show_member(show_id));

create policy "items are deletable by show members" on items
for delete
using (is_show_member(show_id));

create policy "item_barcodes are viewable by show members" on item_barcodes
for select
using (
  exists (
    select 1 from items i
    where i.id = item_id
      and is_show_member(i.show_id)
  )
);

create policy "item_barcodes are insertable by show members" on item_barcodes
for insert
with check (
  exists (
    select 1 from items i
    where i.id = item_id
      and is_show_member(i.show_id)
  )
);

create policy "item_barcodes are deletable by show members" on item_barcodes
for delete
using (
  exists (
    select 1 from items i
    where i.id = item_id
      and is_show_member(i.show_id)
  )
);

create policy "movements are viewable by show members" on movements
for select
using (
  exists (
    select 1 from items i
    where i.id = item_id
      and is_show_member(i.show_id)
  )
);

create policy "movements are insertable by show members" on movements
for insert
with check (
  exists (
    select 1 from items i
    where i.id = item_id
      and is_show_member(i.show_id)
  )
);

create policy "ins_outs are viewable by show members" on ins_outs
for select
using (is_show_member(show_id));

create policy "ins_outs are insertable by show members" on ins_outs
for insert
with check (is_show_member(show_id));
