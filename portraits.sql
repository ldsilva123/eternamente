insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('lv-portraits','lv-portraits',false,524288,array['image/jpeg']);
create policy lv_portrait_view on storage.objects for select to anon,authenticated using(
 bucket_id='lv-portraits' and (name='user/'||(select auth.uid())::text||'.jpg' or
 exists(select 1 from public.memorials m where storage.objects.name='memorial/'||m.id::text||'.jpg' and (m.is_public or m.created_by=(select auth.uid())))));
create policy lv_portrait_add on storage.objects for insert to authenticated with check(
 bucket_id='lv-portraits' and (name='user/'||(select auth.uid())::text||'.jpg' or
 exists(select 1 from public.memorials m where storage.objects.name='memorial/'||m.id::text||'.jpg' and m.created_by=(select auth.uid()))));
create policy lv_portrait_change on storage.objects for update to authenticated using(
 bucket_id='lv-portraits' and (name='user/'||(select auth.uid())::text||'.jpg' or
 exists(select 1 from public.memorials m where storage.objects.name='memorial/'||m.id::text||'.jpg' and m.created_by=(select auth.uid()))))
 with check(bucket_id='lv-portraits' and (name='user/'||(select auth.uid())::text||'.jpg' or
 exists(select 1 from public.memorials m where storage.objects.name='memorial/'||m.id::text||'.jpg' and m.created_by=(select auth.uid()))));
