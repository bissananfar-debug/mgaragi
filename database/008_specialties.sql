-- تخصصان جديدان
begin;
insert into public.specialties(name_ar,name_fr,name_en,slug) values('الطب النفسي','Psychiatrie','Psychiatry','psychiatry'),('الغدد والسكري','Endocrinologie','Endocrinology','endocrinology') on conflict(slug) do nothing;
insert into public.card_images(specialty_id,symbol) select s.id,x from public.specialties s join (values('psychiatry','🧠'),('endocrinology','🧬')) v(slug,x) on v.slug=s.slug on conflict do nothing;
commit;
