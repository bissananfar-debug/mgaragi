-- نفّذه مرة واحدة بعد 005
begin;
create table public.forum_posts (
  id uuid primary key default gen_random_uuid(),
  specialty_id uuid references public.specialties(id), -- فارغ = المنتدى العام
  parent_id uuid references public.forum_posts(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete cascade, -- فارغ = سؤال مريض
  body text not null check (char_length(body) between 10 and 2000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now());
create index forum_parent_idx on public.forum_posts(parent_id);
alter table public.forum_posts enable row level security;
grant all on public.forum_posts to service_role;

create function public.forum_list(p_specialty text) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare sid uuid; me uuid; result jsonb;
begin
  select id into sid from specialties where slug=p_specialty;
  select id into me from doctors where user_id=auth.uid() and verification_status='active';
  with posts as (
    select p.*, case when d.id is null then null else jsonb_build_object('slug',d.slug,'name_ar',d.name_ar,'name_fr',d.name_fr,'photo',d.photo_url,'specialty_ar',s.name_ar,'specialty_fr',s.name_fr) end as author
    from forum_posts p left join doctors d on d.id=p.doctor_id left join specialties s on s.id=d.specialty_id
    where not p.is_hidden and (d.id is null or d.verification_status='active'))
  select coalesce(jsonb_agg(x.j order by x.created_at desc),'[]'::jsonb) into result from (
    select t.created_at, jsonb_build_object('id',t.id,'body',t.body,'author',t.author,'replies',
      coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'body',r.body,'author',r.author) order by r.created_at) from posts r where r.parent_id=t.id),'[]'::jsonb)) j
    from posts t where t.parent_id is null and t.specialty_id is not distinct from sid
      -- سؤال المريض لا يظهر للعموم قبل أن يجيب عنه طبيب
      and (t.doctor_id is not null or me is not null or exists(select 1 from posts r where r.parent_id=t.id))
    order by t.created_at desc limit 30) x;
  return jsonb_build_object('doctor',me is not null,'posts',result);
end$$;

create function public.forum_post(p_specialty text,p_parent uuid,p_body text) returns void language plpgsql security definer set search_path=public as $$
declare sid uuid; me uuid;
begin
  select id into me from doctors where user_id=auth.uid() and verification_status='active';
  if p_parent is not null then
    if me is null then raise exception 'forbidden'; end if;
    select specialty_id into sid from forum_posts where id=p_parent and parent_id is null and not is_hidden;
    if not found then raise exception 'not_found'; end if;
  else
    if coalesce(p_specialty,'')<>'' then select id into sid from specialties where slug=p_specialty; if sid is null then raise exception 'invalid_input'; end if; end if;
    -- حد عام لأسئلة الزوار ضد الإغراق
    if me is null and (select count(*) from forum_posts where doctor_id is null and created_at>now()-interval '1 hour')>=30 then raise exception 'too_many'; end if;
  end if;
  insert into forum_posts(specialty_id,parent_id,doctor_id,body) values(sid,p_parent,me,trim(p_body));
end$$;

create function public.forum_hide(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not (has_role(auth.uid(),'admin') or exists(select 1 from forum_posts p join doctors d on d.id=p.doctor_id where p.id=p_id and d.user_id=auth.uid())) then raise exception 'forbidden'; end if;
  update forum_posts set is_hidden=true where id=p_id;
end$$;
revoke all on function public.forum_list(text),public.forum_post(text,uuid,text),public.forum_hide(uuid) from public;
grant execute on function public.forum_list(text),public.forum_post(text,uuid,text) to anon,authenticated;
grant execute on function public.forum_hide(uuid) to authenticated;
commit;
notify pgrst, 'reload schema';
