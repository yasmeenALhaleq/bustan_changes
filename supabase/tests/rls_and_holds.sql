-- اختبار RLS وحجز الدروس وحذف الحساب (AC-P2، AC-P6 هـ/ز، القسم 7).
-- بيشتغل كله جوّا بلوك واحد وبيرمي ALL_OK بالآخر، فكل التغييرات بترجع (rollback).
-- شغّليه من SQL Editor بـ Supabase: النتيجة الصح خطأ نصه «ALL_OK: ...».

do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  ka uuid := gen_random_uuid(); kb uuid := gen_random_uuid();
  n int; r json; ok text := '';
begin
  insert into auth.users (id, email, aud, role) values (a, 'a@test.invalid', 'authenticated', 'authenticated'), (b, 'b@test.invalid', 'authenticated', 'authenticated');

  -- العيلة A
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.children (id, nickname, age, companion) values (ka, 'سوسو', 'kg2', 'zaid');
  insert into public.events (id, child_id, kind, ref) values (gen_random_uuid(), ka, 'lesson_done', 'colors');
  reset role;

  -- العيلة B ما بتشوف ولا بتكتب لـ A
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.children; if n <> 0 then raise exception 'B sees A children'; end if;
  select count(*) into n from public.events; if n <> 0 then raise exception 'B sees A events'; end if;
  begin
    insert into public.events (id, child_id, kind) values (gen_random_uuid(), ka, 'sticker');
    raise exception 'B wrote A event';
  exception when insufficient_privilege then ok := ok || 'rls-insert ';
  end;
  update public.children set nickname = 'x' where id = ka; get diagnostics n = row_count; if n <> 0 then raise exception 'B updated A'; end if;
  begin
    perform public.start_lesson(ka, 'colors');
    raise exception 'B started A lesson';
  exception when sqlstate 'P0001' then ok := ok || 'rpc-own ';
  end;
  insert into public.children (id, nickname, age, companion) values (kb, 'زوزو', 'kg1', 'nor');
  reset role;

  -- حجز الدرس: واحد بس، والتاني busy، والسرقة بتزبط
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := public.start_lesson(ka, 'colors'); if (r->>'seconds')::int <> 600 then raise exception 'seconds %', r; end if;
  begin perform public.start_lesson(ka, 'colors'); raise exception 'second start allowed';
  exception when sqlstate 'P0001' then if sqlerrm <> 'busy' then raise; end if; ok := ok || 'busy '; end;
  r := public.start_lesson(ka, 'colors', true); ok := ok || 'steal ';
  -- الوقت: 600 ثانية مستخدمة = time_up
  insert into public.events (id, child_id, kind, value, hold_id) values (gen_random_uuid(), ka, 'usage', 600, (r->>'hold_id')::uuid);
  perform public.end_lesson(ka, (r->>'hold_id')::uuid);
  begin perform public.start_lesson(ka, 'colors'); raise exception 'started after time up';
  exception when sqlstate 'P0001' then if sqlerrm <> 'time_up' then raise; end if; ok := ok || 'time_up '; end;

  -- حذف الحساب: الطفل ما بيرجع
  perform public.delete_account();
  reset role;
  select count(*) into n from public.children where id = ka; if n <> 0 then raise exception 'child not deleted'; end if;
  select count(*) into n from auth.users where id = a; if n <> 0 then raise exception 'auth user not deleted'; end if;
  begin
    insert into public.children (id, parent_id, nickname, age, companion) values (ka, b, 'x', 'kg1', 'zaid');
    raise exception 'deleted id came back';
  exception when sqlstate 'P0001' then ok := ok || 'deleted-log '; end;

  raise exception 'ALL_OK: %', ok;
end $$;

do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); ka uuid := gen_random_uuid(); ok text := '';
begin
  insert into auth.users (id, email, aud, role) values (a, 'a@test.invalid', 'authenticated', 'authenticated'), (b, 'b@test.invalid', 'authenticated', 'authenticated');
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.children (id, nickname, age, companion) values (ka, 'سوسو', 'kg2', 'zaid');
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.start_lesson(ka, 'colors');
  exception when sqlstate 'P0001' then if sqlerrm <> 'not_found' then raise; end if; ok := ok || 'rpc-own '; end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.delete_account();
  reset role;
  begin insert into public.children (id, parent_id, nickname, age, companion) values (ka, b, 'x', 'kg1', 'zaid');
  exception when sqlstate 'P0001' then if sqlerrm <> 'deleted' then raise; end if; ok := ok || 'deleted-log '; end;
  raise exception 'ALL_OK: %', ok;
end $$;
