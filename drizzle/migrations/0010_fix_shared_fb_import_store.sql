CREATE OR REPLACE FUNCTION public.grant_vendor_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if new.owner_id = '00000000-0000-0000-0000-000000000001'::uuid then return new; end if;
  insert into public.user_roles (user_id, role) values (new.owner_id, 'vendor') on conflict do nothing;
  return new;
end $$;

CREATE OR REPLACE FUNCTION public.admin_import_fb_product(_title text, _price numeric, _phone text, _description text, _image text, _source_url text, _publish boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _vendor uuid; _id uuid; _wa text := regexp_replace(coalesce(_phone,''), '[^0-9]', '', 'g');
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  if char_length(trim(coalesce(_title,''))) < 2 or _price is null or _price <= 0 then raise exception 'invalid'; end if;
  select id into _vendor from public.vendors where owner_id = '00000000-0000-0000-0000-000000000001'::uuid limit 1;
  if _vendor is null then
    insert into public.vendors(name, city, owner_id, verified) values ('Annonces Facebook', 'Maroc', '00000000-0000-0000-0000-000000000001'::uuid, false) returning id into _vendor;
  end if;
  if _wa like '0%' then _wa := '212' || substr(_wa, 2); end if;
  insert into public.products(vendor_id, name_fr, category, condition, price, stock, active, image_url, specs)
  values (_vendor, left(trim(_title), 200), 'Divers', 'used', _price, 1, coalesce(_publish,false), nullif(_image,''),
    jsonb_strip_nulls(jsonb_build_object('description', left(coalesce(_description,''),3000), 'phone', trim(coalesce(_phone,'')), 'whatsapp', nullif(_wa,''), 'source_url', nullif(_source_url,''), 'source', 'facebook', 'review', case when _publish then 'approved' else 'pending' end, 'gallery', case when coalesce(_image,'') <> '' then jsonb_build_array(_image) end)))
  returning id into _id;
  return _id;
end $$;
REVOKE EXECUTE ON FUNCTION public.admin_import_fb_product(text, numeric, text, text, text, text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_import_fb_product(text, numeric, text, text, text, text, boolean) TO authenticated, service_role;