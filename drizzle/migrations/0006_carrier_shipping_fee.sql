CREATE OR REPLACE FUNCTION public.checkout_atomic(payload jsonb, buyer_id uuid, demo_lines jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare item record; p public.products%rowtype; line jsonb; lines jsonb := '[]'::jsonb; subtotal numeric := 0; ship numeric; installation numeric := coalesce((payload->>'installFee')::numeric,0); oid uuid; code text := 'PM-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12));
begin
 if payload->>'payment' <> 'cod' then raise exception 'Unsupported payment'; end if;
 for item in select value->>'id' as id, sum((value->>'qty')::int)::int as qty from jsonb_array_elements(payload->'items') group by value->>'id' order by value->>'id' loop
  if item.qty < 1 or item.qty > 50 then raise exception 'Invalid quantity'; end if;
  select value into line from jsonb_array_elements(demo_lines) where value->>'product_id' = item.id;
  if line is not null then
   if item.qty > (line->>'stock')::int then raise exception 'Insufficient stock'; end if;
   line := line - 'stock' || jsonb_build_object('qty',item.qty);
  else
   select * into p from public.products where id::text = item.id for update;
   if not found or not p.active or p.stock < item.qty then raise exception 'Insufficient stock'; end if;
   update public.products set stock = stock - item.qty where id = p.id;
   line := jsonb_build_object('product_id',p.id,'vendor_id',p.vendor_id,'name',p.name_fr,'oem',p.oem,'unit_price',p.price,'qty',item.qty);
  end if;
  subtotal := subtotal + (line->>'unit_price')::numeric * item.qty;
  lines := lines || jsonb_build_array(line);
 end loop;
 if jsonb_array_length(lines) = 0 then raise exception 'Empty order'; end if;
 ship := case when subtotal > 500 then 0 else coalesce(nullif(payload->>'shipFee','')::numeric,35) end;
 insert into public.orders(code,user_id,buyer_email,buyer_name,phone,region,city,address,delivery_mode,garage_id,payment_method,subtotal,shipping,install_fee,total)
 values(code,buyer_id,lower(payload->>'email'),payload->>'name',payload->>'phone',payload->>'region',payload->>'city',payload->>'address',payload->>'mode',payload->>'garageId','cod',subtotal,ship,installation,subtotal+ship+installation) returning id into oid;
 insert into public.order_items(order_id,product_id,vendor_id,name,oem,unit_price,qty)
 select oid,value->>'product_id',(value->>'vendor_id')::uuid,value->>'name',value->>'oem',(value->>'unit_price')::numeric,(value->>'qty')::int from jsonb_array_elements(lines);
 if buyer_id is not null then
 insert into public.profiles(id,full_name,phone,region,city,address) values(buyer_id,payload->>'name',payload->>'phone',payload->>'region',payload->>'city',payload->>'address') on conflict(id) do update set full_name=excluded.full_name,phone=excluded.phone,region=excluded.region,city=excluded.city,address=excluded.address,updated_at=now();
 end if;
 return jsonb_build_object('code',code,'total',subtotal+ship+installation);
end $function$;