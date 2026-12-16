-- Relations describe the person in from_memorial_id.
create index lv_family_target on public.memorial_connections(to_memorial_id);
revoke insert, update, delete, truncate on public.memorial_connections from anon, authenticated;
grant select on public.memorial_connections to anon,authenticated;
create policy lv_visible_connections on public.memorial_connections as restrictive for select to anon,authenticated using(
 exists(select 1 from public.memorials m where m.id=from_memorial_id) and
 exists(select 1 from public.memorials m where m.id=to_memorial_id));
create table public.family_requests(
 source_id uuid not null references public.memorials on delete cascade,
 target_id uuid not null references public.memorials on delete cascade,
 source_role text not null,target_role text not null,
 sender uuid not null references auth.users on delete cascade,
 primary key(source_id,target_id),check(source_id<>target_id));
create unique index lv_pair on public.family_requests(least(source_id,target_id),greatest(source_id,target_id));
alter table public.family_requests enable row level security;
revoke all on public.family_requests from anon,authenticated;
grant select on public.family_requests to authenticated;
create policy lv_request_read on public.family_requests for select to authenticated using(sender=(select auth.uid()) or exists(select 1 from public.memorials where id=target_id and created_by=(select auth.uid())));
create function public.lv_family(a uuid,b uuid,action text,ar text default '',br text default '') returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); x uuid; y uuid; visible boolean; r public.family_requests%rowtype;
begin
 if u is null or a=b then raise exception 'Invalid request'; end if;
 perform 1 from public.memorials where id in(a,b) order by id for update;
 select created_by into x from public.memorials where id=a;
 select created_by,is_public into y,visible from public.memorials where id=b;
 if x is distinct from u or y is null then raise exception 'Owner required'; end if;
 if action='unlink' then
 delete from public.memorial_connections where (from_memorial_id,to_memorial_id) in ((a,b),(b,a)) and created_by is not null;
 return 'Removed';
 elsif action in ('accept','decline') then
 delete from public.family_requests where source_id=b and target_id=a and sender=y returning * into r;
 if not found then raise exception 'Request expired'; end if;
 if action='decline' then return 'Declined';end if;
 ar:=r.target_role;br:=r.source_role;
 elsif action='cancel' then
 delete from public.family_requests where source_id=a and target_id=b and sender=u;
 return 'Cancelled';
 elsif action='link' then
 if not coalesce((ar in ('father','mother','parent') and br in ('daughter','son','child')) or
 (br in ('father','mother','parent') and ar in ('daughter','son','child')) or
 (ar in ('sister','brother','sibling') and br in ('sister','brother','sibling')) or
 (ar in ('husband','wife','partner') and br in ('husband','wife','partner')) or
 (ar='grandparent' and br='grandchild') or (br='grandparent' and ar='grandchild') or
 (ar='cousin' and br='cousin'),false) then raise exception 'Check both relationships';end if;
 if x<>y then
 if visible is not true or not exists(select 1 from public.memorials where id=a and is_public) then raise exception 'Public memorials required';end if;
 insert into public.family_requests values(a,b,ar,br,u);
 insert into public.notifications(user_id,type,title,body,link) select y,'family','Family','Family request · '||name,'/memorial/'||slug||'?family=1' from public.memorials where id=b;
 return 'Request sent';
 end if;
 else raise exception 'Invalid action';end if;
 insert into public.memorial_connections(from_memorial_id,to_memorial_id,relation,created_by) values(a,b,ar,u),(b,a,br,u);
 return 'Linked';
end $$;
revoke execute on function public.lv_family(uuid,uuid,text,text,text) from public,anon;
grant execute on function public.lv_family(uuid,uuid,text,text,text) to authenticated;
