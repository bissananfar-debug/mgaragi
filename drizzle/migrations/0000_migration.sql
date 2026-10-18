create type public.app_role as enum ('admin', 'vendor', 'buyer');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text, email text, region text, city text, address text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Own profile read" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Own profile update" on public.profiles for update to authenticated using (auth.uid() = id);

create table public.saved_vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  year int not null, make text not null, model text not null, engine text not null,
  created_at timestamptz not null default now(),
  unique (user_id, year, make, model, engine)
);
grant select, insert, delete on public.saved_vehicles to authenticated;
grant all on public.saved_vehicles to service_role;
alter table public.saved_vehicles enable row level security;
create policy "Own vehicles read" on public.saved_vehicles for select to authenticated using (auth.uid() = user_id);
create policy "Own vehicles insert" on public.saved_vehicles for insert to authenticated with check (auth.uid() = user_id);
create policy "Own vehicles delete" on public.saved_vehicles for delete to authenticated using (auth.uid() = user_id);

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique,
  name text not null check (char_length(name) between 2 and 80),
  city text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.vendors to anon;
grant select, insert, update on public.vendors to authenticated;
grant all on public.vendors to service_role;
alter table public.vendors enable row level security;
create policy "Vendors are public" on public.vendors for select to anon, authenticated using (true);
create policy "Create own store" on public.vendors for insert to authenticated with check (auth.uid() = owner_id and verified = false);
create policy "Update own store" on public.vendors for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- prevent owners from self-verifying
create or replace function public.vendors_protect_verified() returns trigger language plpgsql set search_path = public as $$
begin
  if new.verified is distinct from old.verified and not public.has_role(auth.uid(), 'admin') then
    new.verified := old.verified;
  end if;
  return new;
end $$;
create trigger vendors_protect_verified before update on public.vendors for each row execute function public.vendors_protect_verified();

create or replace function public.grant_vendor_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_roles (user_id, role) values (new.owner_id, 'vendor') on conflict do nothing;
  return new;
end $$;
create trigger vendors_grant_role after insert on public.vendors for each row execute function public.grant_vendor_role();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  name_fr text not null, name_ar text,
  brand text not null default '', oem text not null default '',
  category text not null,
  condition text not null check (condition in ('oem','adaptable','used')),
  price numeric(10,2) not null check (price > 0),
  old_price numeric(10,2),
  stock int not null default 0 check (stock >= 0),
  fits text[] not null default '{}',
  specs jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index products_vendor_idx on public.products(vendor_id);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Active products are public" on public.products for select to anon, authenticated using (active);
create policy "Vendor reads own products" on public.products for select to authenticated using (exists (select 1 from public.vendors v where v.id = vendor_id and v.owner_id = auth.uid()));
create policy "Vendor inserts own products" on public.products for insert to authenticated with check (exists (select 1 from public.vendors v where v.id = vendor_id and v.owner_id = auth.uid()));
create policy "Vendor updates own products" on public.products for update to authenticated using (exists (select 1 from public.vendors v where v.id = vendor_id and v.owner_id = auth.uid()));
create policy "Vendor deletes own products" on public.products for delete to authenticated using (exists (select 1 from public.vendors v where v.id = vendor_id and v.owner_id = auth.uid()));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid,
  buyer_email text not null, buyer_name text not null, phone text not null,
  region text not null, city text not null, address text,
  delivery_mode text not null check (delivery_mode in ('ship','install')),
  garage_id text, payment_method text not null check (payment_method in ('cod','cmi','wallet')),
  subtotal numeric(10,2) not null, shipping numeric(10,2) not null, install_fee numeric(10,2) not null default 0, total numeric(10,2) not null,
  status text not null default 'confirmed',
  created_at timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id);
create index orders_email_idx on public.orders(lower(buyer_email));
grant select on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null, vendor_id uuid,
  name text not null, oem text not null default '',
  unit_price numeric(10,2) not null, qty int not null check (qty > 0)
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_vendor_idx on public.order_items(vendor_id);
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;

create or replace function public.is_order_vendor(_order_id uuid, _user_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.order_items i join public.vendors v on v.id = i.vendor_id where i.order_id = _order_id and v.owner_id = _user_id)
$$;

create policy "Buyer reads own orders" on public.orders for select to authenticated using (auth.uid() = user_id);
create policy "Vendor reads orders with their items" on public.orders for select to authenticated using (public.is_order_vendor(id, auth.uid()));
create policy "Buyer reads own order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "Vendor reads own order items" on public.order_items for select to authenticated using (exists (select 1 from public.vendors v where v.id = vendor_id and v.owner_id = auth.uid()));

-- New user: profile, buyer role, vehicle from signup data, link earlier guest orders
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email, full_name, phone, region, city, address)
  values (new.id, new.email, m->>'full_name', m->>'phone', m->>'region', m->>'city', m->>'address')
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'buyer') on conflict do nothing;
  if m ? 'vehicle' and (m->'vehicle'->>'year') ~ '^\d{4}$' then
    insert into public.saved_vehicles (user_id, year, make, model, engine)
    values (new.id, (m->'vehicle'->>'year')::int, m->'vehicle'->>'make', m->'vehicle'->>'model', m->'vehicle'->>'engine')
    on conflict do nothing;
  end if;
  return new;
exception when others then
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Link guest orders only once the email address is confirmed
create or replace function public.link_guest_orders() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and (tg_op = 'INSERT' or old.email_confirmed_at is null) then
    update public.orders set user_id = new.id where user_id is null and lower(buyer_email) = lower(new.email);
  end if;
  return new;
exception when others then
  return new;
end $$;
create trigger on_auth_user_confirmed after insert or update of email_confirmed_at on auth.users for each row execute function public.link_guest_orders();