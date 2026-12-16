import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import Stripe from 'stripe'
import {POST} from '../src/app/api/stripe/webhook/route.ts'
const db=new PGlite()
const a='00000000-0000-0000-0000-000000000001', b='00000000-0000-0000-0000-000000000002'
await db.exec(`create role authenticated;create role anon;create role service_role;
create schema auth;create schema storage;
create table auth.users(id uuid primary key);insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;
create table memorials(id int,name text,slug text,created_by uuid,created_at timestamptz,is_public boolean default false);alter table memorials enable row level security;create policy existing on memorials for select using(true);create table notifications(user_id uuid,type text,title text,body text,is_read boolean,created_at timestamptz);alter table notifications enable row level security;create policy own on notifications using(user_id=auth.uid());create table comments(memorial_id int,is_approved boolean);
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;
create policy existing on storage.objects for insert with check(true);grant usage on schema auth,storage to authenticated;grant insert on storage.objects to authenticated;grant select on memorials to authenticated;`)
await db.exec(fs.readFileSync('setup.sql','utf8'))
await db.exec(`set app.uid='${a}';insert into memorials values (1,'Maria','m','${a}');insert into comments values(1,true);
set role authenticated;insert into storage.objects values('memorial-photos','m/a.jpg');set app.uid='${b}';`)
await assert.rejects(db.exec("insert into storage.objects values('memorial-photos','m/b.jpg')"),/row-level security/)
assert.equal((await db.query('select * from notifications')).rows.length,0)
assert.equal((await db.query('select * from memorials')).rows.length,0)
await db.exec('reset role')
Object.assign(process.env,{STRIPE_SECRET_KEY:'sk_test_fake',STRIPE_WEBHOOK_SECRET:'whsec_fake',SUPABASE_SERVICE_ROLE_KEY:'fake',NEXT_PUBLIC_SUPABASE_URL:'https://example.supabase.co'})
const payload=JSON.stringify({type:'checkout.session.completed',created:123,data:{object:{id:'s1',mode:'payment',payment_status:'paid',metadata:{memorialSlug:'m',productId:'rosa',message:'Love'}}}})
const sig=new Stripe('sk_test_fake').webhooks.generateTestHeaderString({payload,secret:'whsec_fake'})
const send=s=>POST(new Request('https://example.org',{method:'POST',body:payload,headers:{'stripe-signature':s}}))
assert.equal((await send('invalid')).status,400)
global.fetch=async(_,init)=>{
 const r=JSON.parse(init.body)
 await db.query('insert into stripe_events(id,slug,product,message,event_time) values($1,$2,$3,$4,$5) on conflict(id) do nothing',[r.id,r.slug,r.product,r.message,r.event_time])
 return new Response('',{status:201})
}
for(let i=0;i<2;i++)assert.equal((await send(sig)).status,200)
assert.equal((await db.query('select * from notifications')).rows.length,2)
await db.close()
console.log('PASS')
