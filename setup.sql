begin;
alter table public.memorials add column if not exists owner_id uuid references auth.users(id) default null;
alter table public.memorials alter column owner_id set default auth.uid();
alter table public.memorials enable row level security;
create policy lv_read on public.memorials for select to authenticated using(owner_id=auth.uid());
create policy lv_create on public.memorials for insert to authenticated with check(owner_id=auth.uid());
create policy lv_owner_check on public.memorials as restrictive for insert with check(owner_id=auth.uid());
create policy lv_edit_check on public.memorials as restrictive for update using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table public.agencies(owner_id uuid primary key references auth.users(id),name text not null);
create table public.notifications(id bigint generated always as identity primary key,recipient uuid not null references auth.users(id),body text not null,created_at timestamptz default now(),seen boolean default false);
create index lv_inbox on public.notifications(recipient,created_at desc);
create table public.stripe_events(id text primary key,event_time bigint not null,slug text,product text,message text,amount int,subscription_id text,recipient uuid,state text);
alter table public.agencies enable row level security;
alter table public.notifications enable row level security;
alter table public.stripe_events enable row level security;
revoke all on public.notifications, public.agencies, public.stripe_events from anon, authenticated;
grant select on public.agencies,public.notifications to authenticated;
grant update(seen) on public.notifications to authenticated;
grant all on public.stripe_events to service_role;
create policy agency_self on public.agencies for select to authenticated using(owner_id=auth.uid());
create policy inbox_self on public.notifications for select to authenticated using(recipient=auth.uid());
create policy inbox_read on public.notifications for update to authenticated using(recipient=auth.uid()) with check(recipient=auth.uid());
create function public.lv_notify() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='comments' then
 if new.is_approved and (tg_op='INSERT' or old.is_approved is not true) then
 insert into public.notifications(recipient,body) select owner_id,'New memory · '||name from public.memorials where id=new.memorial_id and owner_id is not null;
 end if;
 elsif new.subscription_id is not null then
 insert into public.notifications(recipient,body) values(new.recipient,'Subscription · '||new.state);
 else
 insert into public.notifications(recipient,body) select owner_id,'Flowers · '||name||' · '||coalesce(new.message,'') from public.memorials where slug=new.slug and owner_id is not null;
 end if;
 return new;
end $$;
create trigger lv_comment after insert or update of is_approved on public.comments for each row execute function public.lv_notify();
create trigger lv_payment after insert on public.stripe_events for each row execute function public.lv_notify();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('memorial-photos','memorial-photos',true,5242880,array['image/jpeg','image/webp','image/png'])
on conflict(id) do update set file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy lv_list on storage.objects for select using(bucket_id='memorial-photos' and exists(select 1 from public.memorials m where m.slug=split_part(storage.objects.name,'/',1)));
create policy lv_upload on storage.objects for insert to authenticated with check(bucket_id='memorial-photos' and exists(select 1 from public.memorials m where m.owner_id=auth.uid() and m.slug=split_part(storage.objects.name,'/',1)));
create policy lv_limit on storage.objects as restrictive for insert with check(bucket_id<>'memorial-photos' or exists(select 1 from public.memorials m where m.owner_id=auth.uid() and m.slug=split_part(storage.objects.name,'/',1)));
commit;
