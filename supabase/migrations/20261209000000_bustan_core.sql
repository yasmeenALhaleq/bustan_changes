-- بستان الزيتون: الأطفال، والأحداث (لا تُعدَّل)، وحجوزات الدروس، وسجل الحذف. PORTFOLIO-PLAN 3.2 و7.

create table public.children (
  id uuid primary key,
  parent_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 20),
  age text not null check (age in ('kg1', 'kg2', 'g1')),
  companion text not null check (companion in ('zaid', 'nor')),
  session_minutes int not null default 10 check (session_minutes in (5, 10, 15, 20)),
  created_at timestamptz not null default now()
);
create index children_parent_idx on public.children (parent_id);

-- أحداث التقدّم والاستخدام. المعرّف من الجهاز، فإعادة الرفع ما بتكرّر.
create table public.events (
  id uuid primary key,
  child_id uuid not null references public.children (id) on delete cascade,
  parent_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('lesson_done', 'sticker', 'word', 'usage', 'usage_settle')),
  ref text,
  value int not null default 0 check (value between -1000000 and 1000000),
  hold_id uuid,
  device_at timestamptz,
  server_at timestamptz not null default now()
);
create index events_child_idx on public.events (child_id, server_at);
create index events_parent_idx on public.events (parent_id);

-- حجز الدرس الجاري: صف واحد لكل طفل
create table public.lesson_holds (
  child_id uuid primary key references public.children (id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  lesson text not null,
  reserved_seconds int not null,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- سجل الحذف: معرّفات بس، عشان ما يرجع حدث قديم يعيد إنشاء طفل محذوف
create table public.deleted_ids (
  id uuid primary key,
  deleted_at timestamptz not null default now()
);

alter table public.children enable row level security;
alter table public.events enable row level security;
alter table public.lesson_holds enable row level security;
alter table public.deleted_ids enable row level security;

create policy "children: own rows" on public.children
  for all to authenticated
  using (parent_id = (select auth.uid()))
  with check (parent_id = (select auth.uid()));

create policy "events: read own" on public.events
  for select to authenticated
  using (parent_id = (select auth.uid()));

-- الحدث لازم يكون لطفل موجود ومملوك للمستخدم الحالي. ما في تعديل ولا حذف.
create policy "events: insert for own child" on public.events
  for insert to authenticated
  with check (
    parent_id = (select auth.uid())
    and kind <> 'usage_settle'
    and exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid()))
  );

create policy "holds: read own" on public.lesson_holds
  for select to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())));
-- deleted_ids وlesson_holds بتنكتب بس من الدوال تحت

create or replace function public.reject_deleted_ids()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.deleted_ids d where d.id = new.id or d.id = new.parent_id) then
    raise exception 'deleted' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger children_reject_deleted before insert on public.children
  for each row execute function public.reject_deleted_ids();

/* يوم الطفل حسب الخادم بتوقيت عمّان */
create or replace function public.bustan_day(t timestamptz)
returns date language sql immutable set search_path = '' as $$
  select (t at time zone 'Asia/Amman')::date
$$;

/* ثواني اللعب اليوم: لكل حجز الأكبر بين اللي بلّغ عنه الجهاز واللي احتسبه الخادم */
create or replace function public.used_today(p_child uuid)
returns int language sql stable security definer set search_path = '' as $$
  with today as (
    select e.* from public.events e
    where e.child_id = p_child and e.kind in ('usage', 'usage_settle')
      and public.bustan_day(e.server_at) = public.bustan_day(now())
  ),
  per_hold as (
    select greatest(coalesce(sum(value) filter (where kind = 'usage'), 0),
                    coalesce(max(value) filter (where kind = 'usage_settle'), 0)) as s
    from today where hold_id is not null group by hold_id
  )
  select (coalesce((select sum(s) from per_hold), 0)
        + coalesce((select sum(value) from today where hold_id is null and kind = 'usage'), 0))::int
$$;

/* حجز منتهي بدون تقرير: بيحتسب الوقت من بداية الحجز (بحد أقصى المحجوز) */
create or replace function public.settle_hold(p_child uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare h public.lesson_holds;
begin
  select * into h from public.lesson_holds where child_id = p_child;
  if found and h.expires_at < now() then
    insert into public.events (id, child_id, parent_id, kind, ref, value, hold_id, server_at)
    select gen_random_uuid(), p_child, c.parent_id, 'usage_settle', h.lesson,
           least(h.reserved_seconds, extract(epoch from (now() - h.started_at))::int), h.id, h.started_at
    from public.children c where c.id = p_child;
    delete from public.lesson_holds where child_id = p_child;
  end if;
end $$;

/*
 * بداية درس (ذرّية): بتقفل صف الطفل، وبتحجز الرصيد الباقي كله لهالدرس.
 * بترجع {hold_id, seconds}، أو بترفض بـ time_up أو busy.
 */
create or replace function public.start_lesson(p_child uuid, p_lesson text, p_steal boolean default false)
returns json language plpgsql security definer set search_path = '' as $$
declare
  c public.children;
  remaining int;
  h public.lesson_holds;
begin
  select * into c from public.children where id = p_child and parent_id = auth.uid() for update;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;

  perform public.settle_hold(p_child);
  select * into h from public.lesson_holds where child_id = p_child;
  if found then
    if not p_steal then raise exception 'busy' using errcode = 'P0001'; end if;
    -- «العب هون»: الحجز القديم بينسكّر بالوقت اللي مرق
    insert into public.events (id, child_id, parent_id, kind, ref, value, hold_id, server_at)
    values (gen_random_uuid(), p_child, c.parent_id, 'usage_settle', h.lesson,
            least(h.reserved_seconds, extract(epoch from (now() - h.started_at))::int), h.id, h.started_at);
    delete from public.lesson_holds where child_id = p_child;
  end if;

  remaining := c.session_minutes * 60 - public.used_today(p_child);
  if remaining <= 0 then raise exception 'time_up' using errcode = 'P0001'; end if;

  insert into public.lesson_holds (child_id, lesson, reserved_seconds, expires_at)
  values (p_child, p_lesson, remaining, now() + make_interval(secs => remaining + 120))
  returning * into h;
  return json_build_object('hold_id', h.id, 'seconds', remaining);
end $$;

/* آخر الدرس: بيفك الحجز. الوقت نفسه بيوصل كأحداث usage من الجهاز. */
create or replace function public.end_lesson(p_child uuid, p_hold uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.children where id = p_child and parent_id = auth.uid()) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  delete from public.lesson_holds where child_id = p_child and id = p_hold;
end $$;

/* الرصيد الباقي اليوم، للعرض */
create or replace function public.remaining_today(p_child uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare c public.children;
begin
  select * into c from public.children where id = p_child and parent_id = auth.uid();
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  perform public.settle_hold(p_child);
  return greatest(0, c.session_minutes * 60 - public.used_today(p_child));
end $$;

/* حذف الحساب (P5): كل الصفوف، وسجل حذف بالمعرّفات بس، وحساب Auth نفسه */
create or replace function public.delete_account()
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_signed_in' using errcode = 'P0001'; end if;
  insert into public.deleted_ids (id) select id from public.children where parent_id = uid on conflict do nothing;
  insert into public.deleted_ids (id) values (uid) on conflict do nothing;
  delete from public.children where parent_id = uid;
  delete from auth.users where id = uid;
end $$;

revoke all on function public.used_today(uuid) from public, anon, authenticated;
revoke all on function public.settle_hold(uuid) from public, anon, authenticated;
revoke all on function public.reject_deleted_ids() from public, anon, authenticated;
revoke all on function public.start_lesson(uuid, text, boolean) from public, anon;
revoke all on function public.end_lesson(uuid, uuid) from public, anon;
revoke all on function public.remaining_today(uuid) from public, anon;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.start_lesson(uuid, text, boolean) to authenticated;
grant execute on function public.end_lesson(uuid, uuid) to authenticated;
grant execute on function public.remaining_today(uuid) to authenticated;
grant execute on function public.delete_account() to authenticated;

