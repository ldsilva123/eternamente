create table public.lv_portrait_editors (
 editor uuid references auth.users on delete cascade,
 memorial_id uuid references public.memorials on delete cascade,
 primary key(editor,memorial_id)
);
alter table public.lv_portrait_editors enable row level security;
revoke all on public.lv_portrait_editors from anon,authenticated;
grant select on public.lv_portrait_editors to authenticated;
create policy lv_own_portrait_permissions on public.lv_portrait_editors for select to authenticated using(editor=(select auth.uid()) and exists(select from public.memorials m where m.id=memorial_id and m.created_by is null and m.is_public));
create policy lv_delegated_add on storage.objects for insert to authenticated with check(bucket_id='lv-portraits' and exists(select from public.lv_portrait_editors e where storage.objects.name='memorial/'||e.memorial_id::text||'.jpg' and e.editor=(select auth.uid())));
create policy lv_delegated_replace on storage.objects for update to authenticated using(bucket_id='lv-portraits' and exists(select from public.lv_portrait_editors e where storage.objects.name='memorial/'||e.memorial_id::text||'.jpg' and e.editor=(select auth.uid()))) with check(bucket_id='lv-portraits' and exists(select from public.lv_portrait_editors e where storage.objects.name='memorial/'||e.memorial_id::text||'.jpg' and e.editor=(select auth.uid())));
create function public.lv_set_portrait(target uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.memorials m set photo_url='portrait:memorial/'||target::text||'.jpg'
 where m.id=target and m.created_by is null and m.is_public and exists(select from public.lv_portrait_editors e where e.editor=auth.uid() and e.memorial_id=target)
 and exists(select from storage.objects o where o.bucket_id='lv-portraits' and o.name='memorial/'||target::text||'.jpg');
 if not found then raise exception 'Portrait unavailable';end if;
end $$;
revoke execute on function public.lv_set_portrait(uuid) from public,anon;
grant execute on function public.lv_set_portrait(uuid) to authenticated;
