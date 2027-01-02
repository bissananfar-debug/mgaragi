-- نفّذه مرة واحدة بعد 004
begin;
alter table public.doctors add column visit_price integer not null default 0 check (visit_price>=0);
alter table public.appointments add column paid_amount integer check (paid_amount>=0), add column followup_of uuid references public.appointments(id);
create table public.clinic_expenses (id uuid primary key default gen_random_uuid(), doctor_id uuid not null references public.doctors(id) on delete cascade,
  spent_on date not null, label text not null check(char_length(label) between 2 and 150), amount integer not null check(amount>0));
alter table public.clinic_expenses enable row level security;
grant all on public.clinic_expenses to service_role;

-- عند إتمام الزيارة: يسجل المدخول، وبعد أول زيارة يقترح مراجعة بعد 15 يوماً
create function public.after_visit() returns trigger language plpgsql security definer set search_path=public,extensions as $$
declare slot record; i integer;
begin
  update appointments set paid_amount=coalesce(paid_amount,(select visit_price from doctors where id=new.doctor_id)) where id=new.id;
  if new.visit_type<>'new' or exists(select 1 from appointments a where a.doctor_id=new.doctor_id and a.id<>new.id and (a.followup_of=new.id
     or (case when new.patient_phone is null then a.patient_name=new.patient_name else a.patient_phone=new.patient_phone end
         and (a.status='completed' or (a.status in ('pending_doctor','confirmed','rescheduled') and not a.queue_only))))) then return null; end if;
  begin
    for i in 15..22 loop
      select * into slot from available_slots(new.doctor_id,(now() at time zone 'Africa/Casablanca')::date+i) where available limit 1;
      if found then
        insert into appointments(doctor_id,patient_id,patient_name,patient_phone,start_at,end_at,source,visit_type,status,manage_token_hash,followup_of)
        values(new.doctor_id,new.patient_id,new.patient_name,new.patient_phone,slot.start_at,slot.end_at,'phone','follow_up','pending_doctor',encode(digest(gen_random_bytes(24),'sha256'),'hex'),new.id);
        exit;
      end if;
    end loop;
  exception when others then raise warning 'followup skipped: %',sqlerrm; -- لا يمنع إنهاء الزيارة
  end;
  return null;
end$$;
create trigger appointments_after_visit after update of status on public.appointments for each row when (new.status='completed' and old.status<>'completed') execute function public.after_visit();

create function public.finance(p_month date) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare did uuid:=owned_doctor_id(); m date:=date_trunc('month',p_month);
begin return jsonb_build_object(
  'price',(select visit_price from doctors where id=did),
  'visits',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',patient_name,'day',(start_at at time zone 'Africa/Casablanca')::date,'amount',coalesce(paid_amount,0)) order by start_at desc) from appointments
     where doctor_id=did and status='completed' and (start_at at time zone 'Africa/Casablanca')>=m and (start_at at time zone 'Africa/Casablanca')<m+interval '1 month'),'[]'::jsonb),
  'expenses',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label,'day',spent_on,'amount',amount) order by spent_on desc) from clinic_expenses where doctor_id=did and spent_on>=m and spent_on<m+interval '1 month'),'[]'::jsonb));
end$$;

create function public.finance_action(p_action text,p_data jsonb) returns void language plpgsql security definer set search_path=public as $$
declare did uuid:=owned_doctor_id(); v integer:=(p_data->>'amount')::integer;
begin
  if p_action='price' then update doctors set visit_price=v where id=did;
  elsif p_action='paid' then update appointments set paid_amount=v where id=(p_data->>'id')::uuid and doctor_id=did and status='completed';
  elsif p_action='expense' then insert into clinic_expenses(doctor_id,spent_on,label,amount) values(did,(p_data->>'day')::date,p_data->>'label',v);
  elsif p_action='delete' then delete from clinic_expenses where id=(p_data->>'id')::uuid and doctor_id=did;
  else raise exception 'invalid_input'; end if;
end$$;

-- مواعيد المراجعة المنتظرة: تؤكدها السكرتارية أو الطبيب، بالوقت المقترح أو بوقت آخر
create function public.followups() returns jsonb language plpgsql stable security definer set search_path=public as $$
declare did uuid:=my_clinic_id();
begin if did is null then raise exception 'forbidden'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',patient_name,'phone',patient_phone,'start_at',start_at) order by start_at) from appointments where doctor_id=did and followup_of is not null and status='pending_doctor'),'[]'::jsonb);
end$$;
create function public.confirm_followup(p_id uuid,p_start timestamptz) returns void language plpgsql security definer set search_path=public as $$
declare did uuid:=my_clinic_id(); a appointments; slot record;
begin
  select * into a from appointments where id=p_id and doctor_id=did and followup_of is not null and status='pending_doctor' for update;
  if not found then raise exception 'not_found'; end if;
  if p_start is not null and p_start<>a.start_at then
    select * into slot from available_slots(did,(p_start at time zone 'Africa/Casablanca')::date) where start_at=p_start and available;
    if not found then raise exception 'slot_taken'; end if;
    update appointments set start_at=slot.start_at,end_at=slot.end_at where id=a.id;
  end if;
  update appointments set status='confirmed' where id=a.id;
end$$;
revoke all on function public.after_visit(),public.finance(date),public.finance_action(text,jsonb),public.followups(),public.confirm_followup(uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.finance(date),public.finance_action(text,jsonb),public.followups(),public.confirm_followup(uuid,timestamptz) to authenticated;
commit;
notify pgrst, 'reload schema';
