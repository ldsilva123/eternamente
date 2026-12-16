-- Family moderation is independent of permission to change photos.
create table public.lv_family_stewards(memorial_id uuid primary key references public.memorials on delete cascade, reviewer uuid not null references auth.users);
create table public.lv_family_proposals(
 id uuid primary key default gen_random_uuid(),a uuid not null references public.memorials on delete cascade,b uuid not null references public.memorials on delete cascade, ar text not null,br text not null,
 created timestamptz not null default now(),fingerprint text not null,check(a<>b));
create unique index lv_proposal_unique on public.lv_family_proposals(least(a,b),greatest(a,b));
create index lv_request_limit on public.lv_family_proposals(fingerprint,created);
create table public.lv_family_votes(
 proposal uuid references public.lv_family_proposals on delete cascade,
 reviewer uuid references auth.users on delete cascade,
 approved boolean not null default false,emailed timestamptz,primary key(proposal,reviewer));
alter table public.lv_family_stewards enable row level security;
alter table public.lv_family_proposals enable row level security;
alter table public.lv_family_votes enable row level security;
revoke all on public.lv_family_stewards,public.lv_family_proposals,public.lv_family_votes from public,anon,authenticated;
grant select,update on public.lv_family_votes to service_role;
grant select on public.lv_family_proposals to service_role;
create function public.lv_reviewers(x uuid,y uuid) returns table(mid uuid,uid uuid)
language sql stable security definer set search_path='' as $$
 select m.id,coalesce(m.created_by,s.reviewer) from public.memorials m left join public.lv_family_stewards s on s.memorial_id=m.id where m.id in (x,y) and m.is_public and not coalesce(m.is_archived,false)
$$;
revoke all on function public.lv_reviewers(uuid,uuid) from public,anon,authenticated;
create function public.lv_propose(a uuid,b uuid,ar text,br text,fp text) returns uuid language plpgsql security definer set search_path='' as $$
declare pid uuid; v uuid;
begin
 if a=b or not coalesce((ar in ('father','mother','parent') and br in ('daughter','son','child')) or
 (br in ('father','mother','parent') and ar in ('daughter','son','child')) or
 (ar in ('sister','brother','sibling') and br in ('sister','brother','sibling')) or
 (ar in ('husband','wife','partner') and br in ('husband','wife','partner')) or
 (ar='grandparent' and br='grandchild') or (br='grandparent' and ar='grandchild') or
 (ar='cousin' and br='cousin'),false) then raise exception 'Invalid relationship';end if;
 perform pg_advisory_xact_lock(hashtext(fp));
 if (select count(*) from public.lv_family_proposals p where p.fingerprint=fp and p.created>now()-interval '1 hour')>=10 then raise exception 'Limit reached';end if;
 perform 1 from public.memorials where id in(a,b) order by id for update;
 if (select count(*) from public.lv_reviewers(a,b))<>2 then raise exception 'Unavailable';end if;
 if exists(select from public.memorial_connections where (from_memorial_id,to_memorial_id) in ((a,b),(b,a))) then raise exception 'Already linked';end if;
 insert into public.lv_family_proposals(a,b,ar,br,fingerprint) values(a,b,ar,br,fp) returning id into pid;
 for v in select distinct uid from public.lv_reviewers(a,b) where uid is not null loop
 insert into public.lv_family_votes(proposal,reviewer) values(pid,v);
 insert into public.notifications(user_id,type,title,body,link) values(v,'family','Family link','Family link for review · '||(select name from public.memorials where id=a)||' / '||(select name from public.memorials where id=b),'/familia');
 end loop;
 return pid;
end $$;
revoke all on function public.lv_propose(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.lv_propose(uuid,uuid,text,text,text) to service_role;
create function public.lv_inbox() returns table(request_id uuid,first_name text,second_name text,first_role text,second_role text,waiting boolean,first_slug text,second_slug text)
language sql stable security definer set search_path='' as $$
 select p.id,f.name,t.name,p.ar,p.br,v.approved,f.slug,t.slug from public.lv_family_proposals p join public.lv_family_votes v on v.proposal=p.id join public.memorials f on f.id=p.a join public.memorials t on t.id=p.b where v.reviewer=auth.uid() and (select count(*) from public.lv_reviewers(p.a,p.b))=2 and exists(select from public.lv_reviewers(p.a,p.b) where uid=auth.uid()) order by p.created desc
$$;
create function public.lv_decide(pid uuid,accept boolean) returns text language plpgsql security definer set search_path='' as $$
declare p public.lv_family_proposals%rowtype; u uuid:=auth.uid();
begin
 select * into p from public.lv_family_proposals where id=pid for update;
 if not found or u is null or not exists(select from public.lv_family_votes where proposal=pid and reviewer=u) or not exists(select from public.lv_reviewers(p.a,p.b) where uid=u) then raise exception 'Not authorised';end if;
 if accept is not true then delete from public.lv_family_proposals where id=pid;return 'Declined';end if;
 update public.lv_family_votes set approved=true where proposal=pid and reviewer=u;
 if (select count(*) from public.lv_reviewers(p.a,p.b))<>2 or exists(select from public.lv_reviewers(p.a,p.b) r where not exists(select from public.lv_family_votes v where v.proposal=pid and v.reviewer=r.uid and v.approved)) then return 'Waiting for the other owner';end if;
 insert into public.memorial_connections(from_memorial_id,to_memorial_id,relation,created_by) values(p.a,p.b,p.ar,u),(p.b,p.a,p.br,u);
 delete from public.lv_family_proposals where id=pid;
 return 'Family link published';
end $$;
revoke all on function public.lv_inbox(),public.lv_decide(uuid,boolean) from public,anon;
grant execute on function public.lv_inbox(),public.lv_decide(uuid,boolean) to authenticated;
-- Keep removal available without the former direct insert path.
create or replace function public.lv_family(a uuid,b uuid,action text,ar text default '',br text default '') returns text language plpgsql security definer set search_path='' as $$
begin
 if action is distinct from 'unlink' or not exists(select from public.lv_reviewers(a,b) where mid=a and uid=auth.uid()) then raise exception 'Approval required';end if;
 delete from public.memorial_connections where (from_memorial_id,to_memorial_id) in ((a,b),(b,a)) and created_by is not null;
 return 'Removed';
end $$;
