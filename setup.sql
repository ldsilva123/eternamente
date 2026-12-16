begin;
alter table public.memorials alter column created_by set default auth.uid();
create index lv_creator on public.memorials(created_by,created_at desc);
create policy lv_visibility on public.memorials as restrictive for select to anon,authenticated using(is_public or created_by=(select auth.uid()));
create policy lv_edit on public.memorials as restrictive for update to anon,authenticated using(created_by=(select auth.uid())) with check(created_by=(select auth.uid()));
create index lv_inbox on public.notifications(user_id,created_at desc);
create table public.agencies(owner_id uuid primary key references auth.users(id),name text not null);
create table public.stripe_events(id text primary key,event_time bigint not null,slug text,product text,message text,amount int,subscription_id text,recipient uuid,state text);
alter table public.agencies enable row level security;
alter table public.stripe_events enable row level security;
revoke all on public.notifications, public.agencies, public.stripe_events from anon, authenticated;
grant select on public.agencies,public.notifications to authenticated;
grant update(is_read) on public.notifications to authenticated;
grant all on public.stripe_events to service_role;
create policy agency_self on public.agencies for select to authenticated using(owner_id=auth.uid());
create function public.lv_notify() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='comments' then
 if new.is_approved and (tg_op='INSERT' or old.is_approved is not true) then
 insert into public.notifications(user_id,type,title,body) select created_by,'memory','New memory','New memory · '||name from public.memorials where id=new.memorial_id and created_by is not null;
 end if;
 elsif new.subscription_id is not null then
 insert into public.notifications(user_id,type,title,body) values(new.recipient,'subscription','Subscription','Subscription · '||new.state);
 else
 insert into public.notifications(user_id,type,title,body) select created_by,'flowers','Flowers','Flowers · '||name||' · '||coalesce(new.message,'') from public.memorials where slug=new.slug and created_by is not null;
 end if;
 return new;
end $$;
revoke execute on function public.lv_notify() from public,anon,authenticated;
create trigger lv_comment after insert or update of is_approved on public.comments for each row execute function public.lv_notify();
create trigger lv_payment after insert on public.stripe_events for each row execute function public.lv_notify();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('memorial-photos','memorial-photos',false,5242880,array['image/jpeg','image/webp','image/png']);
create policy lv_limit on storage.objects as restrictive for insert to anon,authenticated with check(bucket_id<>'memorial-photos' or exists(select 1 from public.memorials m where m.created_by=(select auth.uid()) and m.slug=split_part(storage.objects.name,'/',1)));
create policy lv_list on storage.objects as restrictive for select to anon,authenticated using(bucket_id<>'memorial-photos' or exists(select 1 from public.memorials m where m.slug=split_part(storage.objects.name,'/',1)));
commit;
