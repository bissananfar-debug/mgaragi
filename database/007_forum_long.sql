-- بعد 006: مقالات حتى 10000 حرف
alter table public.forum_posts drop constraint forum_posts_body_check;
alter table public.forum_posts add constraint forum_posts_body_check check (char_length(body) between 10 and 10000);
