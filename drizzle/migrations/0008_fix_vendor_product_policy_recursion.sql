create or replace function public.vendor_has_active_products(_vendor_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.products where vendor_id = _vendor_id and active)
$$;
create or replace function public.owns_vendor(_vendor_id uuid, _user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.vendors where id = _vendor_id and owner_id = _user_id)
$$;
revoke execute on function public.vendor_has_active_products(uuid) from public;
grant execute on function public.vendor_has_active_products(uuid) to anon, authenticated, service_role;
revoke execute on function public.owns_vendor(uuid, uuid) from public, anon;
grant execute on function public.owns_vendor(uuid, uuid) to authenticated, service_role;

drop policy if exists "Vendors with listings are public" on public.vendors;
create policy "Vendors with listings are public" on public.vendors for select to anon, authenticated
  using (public.vendor_has_active_products(id));

drop policy if exists "Vendor reads own products" on public.products;
drop policy if exists "Vendor inserts own products" on public.products;
drop policy if exists "Vendor updates own products" on public.products;
drop policy if exists "Vendor deletes own products" on public.products;
create policy "Vendor reads own products" on public.products for select to authenticated
  using (public.owns_vendor(vendor_id, (select auth.uid())));
create policy "Vendor inserts own products" on public.products for insert to authenticated
  with check (public.owns_vendor(vendor_id, (select auth.uid())));
create policy "Vendor updates own products" on public.products for update to authenticated
  using (public.owns_vendor(vendor_id, (select auth.uid())))
  with check (public.owns_vendor(vendor_id, (select auth.uid())));
create policy "Vendor deletes own products" on public.products for delete to authenticated
  using (public.owns_vendor(vendor_id, (select auth.uid())));