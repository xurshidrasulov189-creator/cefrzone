-- CEFR ZONE Speaking Mock: xavfsizlik tuzatishlari (2026-12-16), 2026-12-14 dagi jamoa hisobotidan.
--
-- QAYERDA ISHGA TUSHIRILADI: CEFR ZONE Supabase loyihasi (https://epsgyumoleqjxtngqhbl.supabase.co)
--   -> SQL Editor -> New query -> shu faylni toʻliq qoʻying -> Run.
--   CEFRprep loyihasida ISHGA TUSHIRMANG (u yerda boshqa jadval va funksiyalar bor).
-- Qayta ishga tushirsa ham xavfsiz (idempotent). Hech qanday natija, oʻquvchi yoki yozuv oʻchirilmaydi.
-- Agar keyinroq cefrzone_setup.sql yoki audio_storage.sql qayta ishga tushirilsa, shu faylni ham qayta ishga tushiring.
--
-- Nima oʻzgaradi
--  1. Boʻsh (null) PIN / parol endi qabul qilinmaydi: st_check (student_me, student_log, group_board, student_tg ...
--     hammasi shu orqali), student_join, t_login.
--  2. Admin / ustoz parolini taxmin qilish cheklandi: bitta internet manzildan 15 daqiqada 8 ta xato -> shu manzil
--     15 daqiqaga bloklanadi; hamma joydan 15 daqiqada 60 ta xato -> xato qilgan manzillar bloklanadi (xato qilmagan
--     manzil, masalan adminning telefoni, toʻgʻri parol bilan kiraveradi). Bloklanganda toʻgʻri parol ham rad etiladi.
--     Admin oʻzi bloklanib qolsa: SQL Editor da   select public.admin_unlock();
--     Yangi admin paroli kamida 10 belgi (change_pw).
--  3. Natijalardagi ballar serverda tozalanadi (faqat raqam), matnlar uzunligi cheklanadi, yozuv havolasi faqat
--     Supabase Storage manzili boʻlishi mumkin: submit_attempt (kirishda), save_scores, list_attempts, get_attempt
--     (bazada oldin saqlangan maʼlumot ham chiqishda tozalanadi).
--  4. submit_attempt cheklovlari: maʼlumot 120 KB gacha, bazaga toʻgʻridan-toʻgʻri yoziladigan (base64) yozuv bittasi
--     2 MB / bir urinishda 4 MB gacha, 20 tadan koʻp emas; soatiga: bir oʻquvchi 6 ta, bitta internet manzil 60 ta,
--     hammasi boʻlib 400 ta urinish; base64 yozuvlar hammasi boʻlib soatiga 25 MB, kuniga 100 MB.
--  5. Storage (speaking-audio): bitta fayl 2 MB gacha; bitta urinish papkasida 24 tadan koʻp fayl yoʻq; soatiga bitta
--     manzildan 320 ta, hammasi boʻlib 1200 ta (kuniga 6000 ta) fayl. Avtomatik tozalash endi faqat urinishga
--     bogʻlangan (haqiqiy) yozuvlarni hisoblaydi, shuning uchun keraksiz fayllar haqiqiy yozuvlarni oʻchirta olmaydi;
--     hech bir urinishga bogʻlanmagan fayllar 3 soatdan keyin oʻchiriladi.
--  6. PIN tiklangandan keyin akkauntni faqat 24 soat ichida va faqat ustoz/admin "PIN ni tiklash" ni bosgan boʻlsa
--     yangi PIN bilan egallash mumkin (oldin guruh kodi + ism kifoya edi, muddatsiz). Yangi ustun students.pin_reset_at.
--  7. app_fb.fn_url endi CEFR ZONE loyihasining student-bot funksiyasiga koʻrsatadi (oldin CEFRprep loyihasiga edi).
-- Oxirida faqat oʻqiydigan holat soʻrovi chiqadi.

-- 2026-12-19: bu fayl CEFRprep bazasida ishga tushirilib, u yerda login buzilgan edi. Endi CEFRprep bazasida
-- (student_sessions jadvali / student_login2 funksiyasi bor joyda) hech narsa oʻzgartirmasdan toʻxtaydi.
do $$
begin
  if to_regclass('public.student_sessions') is not null or to_regprocedure('public.student_login2(text,text)') is not null then
    raise exception 'Bu CEFR ZONE fayli. Siz CEFRprep bazasidasiz: bu yerda ishga tushirmang (hech narsa oʻzgarmadi).';
  end if;
end $$;

create extension if not exists pgcrypto with schema extensions;

-- =====================================================================
-- 0. yordamchilar: soatlik/kunlik hisoblagich, chaqiruvchining internet manzili
-- =====================================================================
create table if not exists public.rate_ctr (
  k text primary key,
  win bigint not null,
  n bigint not null
);
alter table public.rate_ctr enable row level security;
revoke all on table public.rate_ctr from public, anon, authenticated;

-- p_win_secs oynasidagi yangi jami (oyna oʻtsa noldan boshlanadi)
create or replace function public.rate_add(p_key text, p_win_secs int, p_n bigint) returns bigint
language plpgsql volatile security definer set search_path = public as $$
declare w bigint := floor(extract(epoch from clock_timestamp()) / p_win_secs)::bigint * p_win_secs; r bigint;
begin
  insert into rate_ctr as c (k, win, n) values (p_key, w, p_n)
  on conflict (k) do update set n = case when c.win = excluded.win then c.n + excluded.n else excluded.n end, win = excluded.win
  returning n into r;
  if random() < 0.01 then delete from rate_ctr where win < w - 2 * 86400; end if;
  return r;
end $$;

-- cheklovlar uchun manzil: faqat cf-connecting-ip (Cloudflare qoʻyadi, chaqiruvchi tanlay olmaydi). Sarlavha boʻlmasa
-- (SQL Editor, lokal test) null: unda faqat oʻquvchi va umumiy cheklovlar ishlaydi.
create or replace function public.att_ip() returns text
language plpgsql stable security definer set search_path = public as $$
declare h json;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
  exception when others then return null;
  end;
  return left(nullif(trim(h->>'cf-connecting-ip'), ''), 64);
end $$;

-- =====================================================================
-- 1. admin / ustoz paroli: bloklash (CEFRprep security_fix_1214 + fix_1214b bilan bir xil usul)
-- =====================================================================
create table if not exists public.admin_fail_log (
  id bigserial primary key,
  ip text not null,
  what text not null,
  at timestamptz not null default now()
);
create index if not exists admin_fail_log_at on public.admin_fail_log (at);
alter table public.admin_fail_log enable row level security;
revoke all on table public.admin_fail_log from public, anon, authenticated;
revoke all on sequence public.admin_fail_log_id_seq from public, anon, authenticated;

-- 1024 ta manzil hisoblagichi + 1 ta umumiy. Sequence ishlatiladi: "wrong password" xatosi bilan tugagan chaqiruv
-- ularni orqaga qaytarmaydi (jadval qatori qaytarilardi). Qiymat = daqiqa * 1000 + son (999 = shu daqiqagacha bloklangan).
do $$
declare i int;
begin
  for i in 0..1023 loop
    execute format('create sequence if not exists public.adm_fail_%s minvalue 0 start 0', lpad(i::text, 4, '0'));
    execute format('revoke all on sequence public.adm_fail_%s from public, anon, authenticated', lpad(i::text, 4, '0'));
  end loop;
  create sequence if not exists public.adm_fail_all minvalue 0 start 0;
  revoke all on sequence public.adm_fail_all from public, anon, authenticated;
end $$;

-- chaqiruvchining manzili: cf-connecting-ip, boʻlmasa x-forwarded-for ning OXIRGI elementi (gateway qoʻshadi).
-- Tekshirish: saytda admin parolini ataylab xato yozing, keyin SQL Editor da
--   select ip, at from admin_fail_log order by id desc limit 3;   -> oʻz IP manzilingiz chiqishi kerak (10.x / 172.x emas).
create or replace function public.adm_ip() returns text
language plpgsql stable security definer set search_path = public as $$
declare h json; ip text; xff text[];
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
  exception when others then h := null;
  end;
  ip := nullif(trim(h->>'cf-connecting-ip'), '');
  if ip is null then
    xff := string_to_array(coalesce(h->>'x-forwarded-for', ''), ',');
    ip := nullif(trim(xff[coalesce(array_length(xff, 1), 0)]), '');
  end if;
  return left(coalesce(ip, 'unknown'), 64);
end $$;

-- bitta hisoblagich: hozir bloklangan boʻlsa true; p_fail = yana bitta xato qoʻshish
create or replace function public.adm_ctr(p_seq text, p_lim int, p_fail boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare r regclass := ('public.' || p_seq)::regclass;
  v bigint; st bigint; c int; nm bigint := floor(extract(epoch from clock_timestamp()) / 60);
begin
  perform pg_advisory_xact_lock(hashtext('adm:' || p_seq));
  v := coalesce(pg_sequence_last_value(r), 0);
  st := v / 1000; c := v % 1000;
  if c = 999 and nm < st then return true; end if;
  if not p_fail then return false; end if;
  if c = 999 or v = 0 or nm - st >= 15 then st := nm; c := 0; end if;
  c := c + 1;
  if c >= p_lim then
    perform setval(r, (nm + 15) * 1000 + 999, true);
    return true;
  end if;
  perform setval(r, st * 1000 + c, true);
  return false;
end $$;

create or replace function public.adm_cnt(p_seq text) returns int
language plpgsql volatile security definer set search_path = public as $$
declare v bigint := coalesce(pg_sequence_last_value(('public.' || p_seq)::regclass), 0);
  nm bigint := floor(extract(epoch from clock_timestamp()) / 60);
begin
  if v = 0 then return 0; end if;
  if v % 1000 = 999 then return case when nm < v / 1000 then 999 else 0 end; end if;
  return case when nm - v / 1000 < 15 then (v % 1000)::int else 0 end;
end $$;

create or replace function public.adm_bucket(p_ip text) returns text
language sql immutable set search_path = public as $$
  select 'adm_fail_' || lpad((((hashtext(coalesce(p_ip, '')) % 1024) + 1024) % 1024)::text, 4, '0')
$$;

create or replace function public.adm_blocked() returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare b text := adm_bucket(adm_ip());
begin
  if adm_ctr(b, 8, false) then return true; end if;
  return adm_ctr('adm_fail_all', 60, false) and adm_cnt(b) > 0;
end $$;

create or replace function public.adm_fail(p_what text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare ip text := adm_ip();
begin
  perform adm_ctr(adm_bucket(ip), 8, true);
  perform adm_ctr('adm_fail_all', 60, true);
  insert into admin_fail_log (ip, what) values (ip, left(coalesce(p_what, ''), 40));
  if random() < 0.02 then delete from admin_fail_log where at < now() - interval '30 days'; end if;
end $$;

-- favqulodda: hamma bloklarni ochish. Faqat SQL Editor / service_role:  select public.admin_unlock();
create or replace function public.admin_unlock() returns text
language plpgsql volatile security definer set search_path = public as $$
declare r record;
begin
  for r in select c.oid::regclass seq from pg_class c
            where c.relnamespace = 'public'::regnamespace and c.relkind = 'S' and c.relname ~ '^adm_fail_([0-9]+|all)$'
  loop
    perform setval(r.seq, 0, true);
  end loop;
  return 'unlocked';
end $$;

-- admin paroli solishtiriladigan yagona joy (auth_tid, admin_only, own_group, list_attempts ... hammasi shu yerga keladi)
create or replace function public.teacher_ok(pw text) returns boolean
language plpgsql volatile security definer set search_path = public, extensions as $$
declare h text;
begin
  if coalesce(pw, '') = '' then return false; end if;
  if adm_blocked() then return false; end if;
  select pw_hash into h from app_secret where id = 1;
  if h is not null and h = extensions.crypt(pw, h) then return true; end if;
  perform adm_fail('admin');
  return false;
end $$;

create or replace function public.auth_tid(pw text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare t uuid;
begin
  if coalesce(pw, '') like 't:%' then
    select teacher_id into t from teacher_sessions
     where token_hash = encode(extensions.digest(pw, 'sha256'), 'hex') and expires > now();
    if t is null then raise exception 'wrong password'; end if;
    return t;
  end if;
  if not teacher_ok(pw) then raise exception 'wrong password'; end if;
  return null;
end $$;

-- ustoz kirishi (login + parol): boʻsh parol hech qachon qabul qilinmaydi, bloklash ham shu yerda
create or replace function public.t_login(p_login text, p_pw text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r teachers; tok text;
begin
  if adm_blocked() then raise exception 'wrong password'; end if;
  select * into r from teachers where login = lower(trim(coalesce(p_login, '')));
  -- crypt() STRICT: null parol oddiy <> dan oʻtib ketardi (null <> x true emas)
  if r.id is null or r.pw_hash is null or coalesce(p_pw, '') = '' or r.pw_hash is distinct from extensions.crypt(p_pw, r.pw_hash) then
    perform adm_fail('teacher');
    raise exception 'wrong password';
  end if;
  delete from teacher_sessions where expires < now();
  tok := 't:' || encode(extensions.gen_random_bytes(24), 'hex');
  insert into teacher_sessions values (encode(extensions.digest(tok, 'sha256'), 'hex'), r.id, now() + interval '30 days');
  return jsonb_build_object('token', tok, 'name', r.name, 'id', r.id);
end $$;

-- admin paroli kamida 10 belgi, ustoz paroli kamida 6 (oldingidek)
create or replace function public.change_pw(pw text, new_pw text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare t uuid := auth_tid(pw);
begin
  if t is null then
    if length(coalesce(new_pw, '')) < 10 then raise exception 'too short: at least 10 characters'; end if;
    update app_secret set pw_hash = extensions.crypt(new_pw, extensions.gen_salt('bf')) where id = 1;
  else
    if length(coalesce(new_pw, '')) < 6 then raise exception 'password: at least 6 characters'; end if;
    update teachers set pw_hash = extensions.crypt(new_pw, extensions.gen_salt('bf')) where id = t;
  end if;
  return true;
end $$;

-- =====================================================================
-- 2. oʻquvchi PIN: null PIN yoʻq, tiklangan akkauntni faqat 24 soat ichida egallash
-- =====================================================================
alter table public.students add column if not exists pin_reset_at timestamptz;

create or replace function public.st_check(p_sid uuid, p_pin text) returns public.students
language plpgsql security definer set search_path = public, extensions as $$
declare s students;
begin
  select * into s from students where id = p_sid;
  if s.id is null or s.pin_hash is null or coalesce(p_pin, '') = ''
     or s.pin_hash is distinct from extensions.crypt(p_pin, s.pin_hash) then
    raise exception 'wrong pin';
  end if;
  return s;
end $$;

-- PIN i yoʻq akkauntga hozir yozilgan PIN qoʻyilishi mumkinmi? Faqat ustoz/admin "PIN ni tiklash" dan keyin 24 soat.
create or replace function public.st_may_claim(s public.students) returns boolean
language sql stable security definer set search_path = public as $$
  select s.pin_hash is null and s.pin_reset_at is not null and s.pin_reset_at > now() - interval '24 hours';
$$;

create or replace function public.student_join(p_code text, p_name text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare g groups; s students; isnew boolean := false;
  nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); k text := lower(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'));
begin
  if length(k) < 3 or length(k) > 80 then raise exception 'bad name'; end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4,8}$' then raise exception 'bad pin'; end if;
  select * into g from groups where code = upper(trim(coalesce(p_code, '')));
  if g.id is null then raise exception 'wrong group code'; end if;
  select * into s from students where group_id = g.id and name_key = k;
  if s.id is null then
    insert into students (group_id, name, name_key, pin_hash)
    values (g.id, nm, k, extensions.crypt(p_pin, extensions.gen_salt('bf')))
    returning * into s; isnew := true;
  elsif s.pin_hash is null then
    if not st_may_claim(s) then raise exception 'pin reset needed: ask your teacher'; end if;
    update students set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')), pin_reset_at = null
     where id = s.id returning * into s; isnew := true;
  else
    -- PIN guessing limit (2026-12-16 review): 8 wrong PINs per account in 15 min, 100 tries per address an hour.
    -- Wrong answers are RETURNED ({error}), not raised, so the counters are kept (a raise would roll them back).
    -- The site already shows {error:'locked', mins} as "Juda koʻp notoʻgʻri PIN. N daqiqadan keyin..." (reading.js stLogin).
    if rate_add('pin:' || s.id, 900, 0) >= 8 then return jsonb_build_object('error', 'locked', 'mins', 15); end if;
    if rate_add('pin:ip:' || md5(coalesce(att_ip(), '?')), 3600, 1) > 100 then return jsonb_build_object('error', 'locked', 'mins', 60); end if;
    if s.pin_hash is distinct from extensions.crypt(p_pin, s.pin_hash) then
      perform rate_add('pin:' || s.id, 900, 1);
      return jsonb_build_object('error', 'wrong pin');
    end if;
  end if;
  return jsonb_build_object('sid', s.id, 'name', s.name, 'group', g.name, 'new', isnew);
end $$;

-- ustoz/admin "PIN ni tiklash": 24 soatlik oyna ochiladi
create or replace function public.t_student(pw text, p_sid uuid, p_action text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform own_group(pw, (select group_id from students where id = p_sid));
  if p_action = 'delete' then delete from students where id = p_sid;
  elsif p_action = 'resetpin' then update students set pin_hash = null, pin_reset_at = now() where id = p_sid;
  end if;
  return found;
end $$;

-- =====================================================================
-- 3. natija maʼlumotini tozalash (faqat raqamlar, cheklangan matnlar, faqat Storage havolasi)
-- =====================================================================
-- son yoki null (lo..hi oraligʻida)
create or replace function public.cz_num(v jsonb, lo numeric, hi numeric) returns jsonb
language plpgsql immutable set search_path = public as $$
declare t text;
begin
  if v is null then return null; end if;
  t := case jsonb_typeof(v) when 'number' then v #>> '{}' when 'string' then trim(v #>> '{}') else null end;
  if t is null or t !~ '^-?[0-9]{1,15}(\.[0-9]{1,12})?([eE][-+]?[0-9]{1,3})?$' then return null; end if;
  return to_jsonb(trim_scale(round(least(hi, greatest(lo, t::numeric)), 3)));
end $$;

-- baho maydoni: "" (baholanmagan) yoki son
create or replace function public.cz_opt(v jsonb, lo numeric, hi numeric) returns jsonb
language sql immutable set search_path = public as $$
  select coalesce(public.cz_num(v, lo, hi), '""'::jsonb)
$$;

-- matn (n belgigacha) yoki null
create or replace function public.cz_txt(v jsonb, n int) returns jsonb
language sql immutable set search_path = public as $$
  select case when v is null then null
              when jsonb_typeof(v) in ('string', 'number', 'boolean') then to_jsonb(left(v #>> '{}', n))
              else null end
$$;

create or replace function public.cz_scores(s jsonb, p_full boolean) returns jsonb
language plpgsql immutable set search_path = public as $$
declare p text; mx numeric; x jsonb; o jsonb; au jsonb := '{}'; te jsonb := '{}'; tc jsonb := '{}'; ai jsonb := '{}'; r jsonb;
begin
  if s is null or jsonb_typeof(s) <> 'object' then return null; end if;
  foreach p in array array['1.1', '1.2', '2', '3'] loop
    mx := case when p = '3' then 6 else 5 end;
    -- automatic marks (made on the student's device)
    x := s->'auto'->p;
    if jsonb_typeof(x) = 'object' then
      o := jsonb_build_object('mark', cz_num(x->'mark', 0, mx), 'words', cz_num(x->'words', 0, 100000),
             'wpm', cz_num(x->'wpm', 0, 2000), 'voicedPct', cz_num(x->'voicedPct', 0, 1000));
      if x ? 'time' then o := o || jsonb_build_object('time', (x->>'time') = 'true'); end if;
      if jsonb_typeof(x->'bands') = 'object' then
        o := o || jsonb_build_object('bands', jsonb_strip_nulls(jsonb_build_object('fc', cz_num(x->'bands'->'fc', 0, 9),
               'lr', cz_num(x->'bands'->'lr', 0, 9), 'gra', cz_num(x->'bands'->'gra', 0, 9))));
      end if;
      if jsonb_typeof(x->'crit') = 'object' then
        o := o || jsonb_build_object('crit', jsonb_strip_nulls(jsonb_build_object('fluency', cz_num(x->'crit'->'fluency', 0, 1),
               'vocabulary', cz_num(x->'crit'->'vocabulary', 0, 1), 'grammar', cz_num(x->'crit'->'grammar', 0, 1),
               'coherence', cz_num(x->'crit'->'coherence', 0, 1))));
      end if;
      au := au || jsonb_build_object(p, jsonb_strip_nulls(o));
    end if;
    if p_full then
      -- teacher marks and band choices
      if s->'teacher' ? p then te := te || jsonb_build_object(p, cz_opt(s->'teacher'->p, 0, mx)); end if;
      x := s->'tcrit'->p;
      if jsonb_typeof(x) = 'object' then
        tc := tc || jsonb_build_object(p, jsonb_build_object('fc', cz_opt(x->'fc', 0, 9), 'lr', cz_opt(x->'lr', 0, 9),
                'gra', cz_opt(x->'gra', 0, 9), 'p', cz_opt(x->'p', 0, 9)));
      end if;
      -- marks made in the teacher's browser with an AI key
      x := s->'ai'->p;
      if jsonb_typeof(x) = 'object' then
        ai := ai || jsonb_build_object(p, jsonb_strip_nulls(jsonb_build_object('part', p, 'mark', cz_num(x->'mark', 0, mx),
          'fc', cz_num(x->'fc', 0, 9), 'lr', cz_num(x->'lr', 0, 9), 'gra', cz_num(x->'gra', 0, 9),
          'grammar', cz_num(x->'grammar', 0, 5), 'vocabulary', cz_num(x->'vocabulary', 0, 5),
          'fluency', cz_num(x->'fluency', 0, 5), 'coherence', cz_num(x->'coherence', 0, 5),
          'feedback_en', cz_txt(x->'feedback_en', 4000), 'feedback_uz', cz_txt(x->'feedback_uz', 4000),
          'better_phrases', case when jsonb_typeof(x->'better_phrases') = 'array' then
              (select coalesce(jsonb_agg(left(e #>> '{}', 400)), '[]'::jsonb)
                 from (select e from jsonb_array_elements(x->'better_phrases') e where jsonb_typeof(e) = 'string' limit 6) z) end)));
      end if;
    end if;
  end loop;
  r := jsonb_build_object('teacher', te, 'auto', au, 'ai', null);
  if p_full then
    if jsonb_typeof(s->'ai') = 'object' then
      r := r || jsonb_build_object('ai', ai || jsonb_strip_nulls(jsonb_build_object(
             'overall_en', cz_txt(s->'ai'->'overall_en', 4000), 'overall_uz', cz_txt(s->'ai'->'overall_uz', 4000))));
    end if;
    if tc <> '{}'::jsonb then r := r || jsonb_build_object('tcrit', tc); end if;
    if s ? 'comment' then r := r || jsonb_build_object('comment', coalesce(cz_txt(s->'comment', 4000), '""'::jsonb)); end if;
  end if;
  return r;
end $$;

create or replace function public.cz_answers(a jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'part', case when x->>'part' in ('1.1', '1.2', '2', '3') then to_jsonb(x->>'part') else to_jsonb(''::text) end,
      'n', coalesce(public.cz_num(x->'n', 0, 99), '0'::jsonb),
      'q', public.cz_txt(x->'q', 1000),
      'limit', coalesce(public.cz_num(x->'limit', 0, 3600), '0'::jsonb),
      'used', coalesce(public.cz_num(x->'used', 0, 36000), '0'::jsonb),
      'voiced', public.cz_num(x->'voiced', 0, 36000),
      'text', public.cz_txt(x->'text', 20000),
      'mime', case when x->>'mime' ~ '^[a-z]{1,20}/[A-Za-z0-9.+-]{1,40}(;[ A-Za-z0-9=.,"+-]{0,80})?$' then to_jsonb(x->>'mime') else to_jsonb(''::text) end,
      'url', case when x->>'url' ~ '^https://[A-Za-z0-9.-]{1,120}/storage/v1/object/public/speaking-audio/[A-Za-z0-9_-]{1,80}/[0-9]{1,2}-[A-Za-z0-9]{16,40}\.(webm|ogg|mp4|mp3|wav|aac)$'
                  then to_jsonb(x->>'url') end)) order by o), '[]'::jsonb)
  from (select x, o from jsonb_array_elements(case when jsonb_typeof(a) = 'array' then a else '[]'::jsonb end) with ordinality t(x, o)
        where jsonb_typeof(x) = 'object' order by o limit 40) z
$$;

-- ism va sarlavhalarda HTML belgilari (< > ") boʻlmaydi
create or replace function public.cz_name(v jsonb, n int) returns jsonb
language sql immutable set search_path = public as $$
  select case when public.cz_txt(v, n) is null then null
              else to_jsonb(regexp_replace(public.cz_txt(v, n) #>> '{}', '[<>"[:cntrl:]]', '', 'g')) end
$$;

-- p_full = false: oʻquvchidan kelgan (faqat avtomatik baholar); true: bazadan chiqayotgan (ustoz baholari ham)
create or replace function public.cz_att(d jsonb, p_id text, p_full boolean) returns jsonb
language plpgsql immutable set search_path = public as $$
declare r jsonb;
begin
  if d is null or jsonb_typeof(d) <> 'object' then d := '{}'::jsonb; end if;
  r := jsonb_strip_nulls(jsonb_build_object(
    'id', p_id,
    'sid', case when d->>'sid' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then to_jsonb(lower(d->>'sid')) end,
    'fbtok', case when d->>'fbtok' ~ '^[A-Za-z0-9]{8,40}$' then to_jsonb(d->>'fbtok') end,
    'student', coalesce(cz_name(d->'student', 80), '""'::jsonb),
    'code', cz_name(d->'code', 40),
    'label', cz_name(d->'label', 80),
    'testId', case when jsonb_typeof(d->'testId') = 'number' then cz_num(d->'testId', -1e12, 1e12) else cz_name(d->'testId', 80) end,
    't', jsonb_build_object('title', coalesce(cz_name(d->'t'->'title', 200), '"Test"'::jsonb),
                            'p3', jsonb_build_object('topic', coalesce(cz_name(d->'t'->'p3'->'topic', 300), '""'::jsonb))),
    'date', coalesce(cz_num(d->'date', 0, 4102444800000), to_jsonb(floor(extract(epoch from now()) * 1000)::bigint)),
    'complete', case when jsonb_typeof(d->'complete') = 'boolean' then d->'complete' end,
    'scores', cz_scores(d->'scores', p_full),
    'answers', cz_answers(d->'answers')));
  if p_full then
    -- keys added by the server (purge_audio) stay
    if jsonb_typeof(d->'audio_purged') = 'boolean' then r := r || jsonb_build_object('audio_purged', d->'audio_purged'); end if;
  end if;
  return r;
end $$;

-- =====================================================================
-- 4. submit_attempt: tozalash + cheklovlar
-- =====================================================================
create or replace function public.submit_attempt(p_id text, p_data jsonb, p_audio jsonb) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare a jsonb; au jsonb := coalesce(p_audio, '[]'::jsonb); inl bigint := 0; x bigint; k text; ip text; d jsonb; nn int;
begin
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{1,80}$' then raise exception 'bad id'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 120000 then raise exception 'data too large'; end if;
  if jsonb_typeof(au) <> 'array' or jsonb_array_length(au) > 20 then raise exception 'bad audio'; end if;
  if exists (select 1 from attempts where id = p_id) then return true; end if;  -- already sent (retry)
  for a in select * from jsonb_array_elements(au) loop
    if jsonb_typeof(a) <> 'object' then raise exception 'bad audio'; end if;
    nn := case when a->>'n' ~ '^[0-9]{1,2}$' then (a->>'n')::int end;
    if nn is null then raise exception 'bad audio'; end if;
    if coalesce(a->>'b64', '') not like 'sb:%' then
      x := octet_length(coalesce(a->>'b64', ''));
      if x > 2000000 then raise exception 'audio too large'; end if;
      inl := inl + x;
    elsif octet_length(a->>'b64') > 300 then raise exception 'bad audio';
    end if;
  end loop;
  if inl > 4000000 then raise exception 'audio too large'; end if;
  d := cz_att(p_data, p_id, false);
  -- cheklovlar: oʻquvchi (sid, boʻlmasa ism + manzil), keyin manzil, keyin umumiy. Xato butun chaqiruvni orqaga
  -- qaytaradi, shuning uchun rad etilgan urinish hech kimning hisobini yemaydi.
  ip := att_ip();
  k := case when d ? 'sid' then 'sid:' || (d->>'sid')
            else 'nm:' || lower(regexp_replace(trim(coalesce(d->>'student', '')), '\s+', ' ', 'g')) || '|' || coalesce(ip, '') end;
  if rate_add('sa:k:' || md5(k), 3600, 1) > 6 then raise exception 'busy'; end if;
  if ip is not null and rate_add('sa:ip:' || md5(ip), 3600, 1) > 60 then raise exception 'busy'; end if;
  if rate_add('sa:all', 3600, 1) > 2000 then raise exception 'busy'; end if;
  if inl > 0 and rate_add('sa:b64:h', 3600, inl) > 25000000 then raise exception 'busy'; end if;
  if inl > 0 and rate_add('sa:b64:d', 86400, inl) > 100000000 then raise exception 'busy'; end if;
  insert into attempts (id, data) values (p_id, d);
  for a in select * from jsonb_array_elements(au) loop
    insert into attempt_audio (attempt_id, n, mime, b64)
    values (p_id, (a->>'n')::int,
            case when a->>'mime' ~ '^[a-z]{1,20}/[A-Za-z0-9.+-]{1,40}(;[ A-Za-z0-9=.,"+-]{0,80})?$' then a->>'mime' else 'audio/webm' end,
            a->>'b64')
    on conflict (attempt_id, n) do nothing;
  end loop;
  return true;
end $$;

-- ustoz baholari: faqat raqam / cheklangan matn
create or replace function public.save_scores(pw text, p_id text, p_scores jsonb) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare t uuid := auth_tid(pw); s jsonb := cz_scores(p_scores, true);
begin
  if s is null or octet_length(p_scores::text) > 60000 then raise exception 'bad scores'; end if;
  update attempts set data = jsonb_set(data, '{scores}', s) where id = p_id and (t is null or teacher_id = t);
  return found;
end $$;

-- natijalar roʻyxati va bitta natija: bazadagi eski maʼlumot ham chiqishda tozalanadi
create or replace function public.list_attempts(pw text) returns setof jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare t uuid := auth_tid(pw);
begin
  return query select cz_att(a.data, a.id, true) || jsonb_strip_nulls(jsonb_build_object('teacher', tt.name, 'group', g.name))
    from attempts a left join teachers tt on tt.id = a.teacher_id left join groups g on g.id = a.group_id
    where t is null or a.teacher_id = t order by a.created_at desc;
end $$;

create or replace function public.get_attempt(pw text, p_id text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare t uuid := auth_tid(pw);
begin
  return (select cz_att(data, id, true) || jsonb_build_object('audio',
            coalesce((select jsonb_agg(jsonb_build_object('n', n,
                        'mime', case when mime ~ '^[a-z]{1,20}/[A-Za-z0-9.+-]{1,40}(;[ A-Za-z0-9=.,"+-]{0,80})?$' then mime else 'audio/webm' end,
                        'b64', case when b64 ~ '^[A-Za-z0-9+/=]*$' then b64 end) order by n)
                      from attempt_audio where attempt_id = p_id), '[]'::jsonb))
          from attempts where id = p_id and (t is null or teacher_id = t));
end $$;

-- =====================================================================
-- 5. Storage (speaking-audio): hajm va soni cheklovi, tozalash haqiqiy yozuvlarni oʻchirmaydi
-- =====================================================================
-- Storage ruxsati (policy) ichida chaqiriladi, shuning uchun anon bajara oladi; lekin bu sxema saytning API siga
-- ochilmagan (Supabase faqat public sxemani ochadi), toʻgʻridan-toʻgʻri chaqirib boʻlmaydi.
create schema if not exists cz_private;
revoke all on schema cz_private from public;
grant usage on schema cz_private to anon, authenticated, service_role;

create or replace function cz_private.au_up_ok(p_name text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare ip text := att_ip(); f text := split_part(coalesce(p_name, ''), '/', 1);
begin
  if coalesce(p_name, '') !~ '^[A-Za-z0-9_-]{1,80}/[0-9]{1,2}-[A-Za-z0-9]{16,40}\.(webm|ogg|mp4|mp3|wav|aac)$' then return false; end if;
  -- bitta urinish = 8 ta javob (+ qayta yuborishlar)
  if (select count(*) from storage.objects o where o.bucket_id = 'speaking-audio' and starts_with(o.name, f || '/')) >= 24 then return false; end if;
  if ip is not null and rate_add('au:ip:' || md5(ip), 3600, 1) > 320 then return false; end if;
  if rate_add('au:all:h', 3600, 1) > 1200 then return false; end if;
  if rate_add('au:all:d', 86400, 1) > 6000 then return false; end if;
  return true;
end $$;
revoke all on function cz_private.au_up_ok(text) from public;
grant execute on function cz_private.au_up_ok(text) to anon, authenticated;

-- avtomatik tozalash: faqat urinishga bogʻlangan fayllar 900 MB chegarasiga hisoblanadi;
-- bogʻlanmagan fayllar 3 soatdan keyin oʻchirish navbatiga tushadi
create or replace function public.audio_cleanup(p_days int default 30) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n_old int; n_orph int; n_big int := 0; tot bigint;
begin
  if p_days < 7 then p_days := 7; end if;
  update attempts set data = data || jsonb_build_object('audio_purged', true)
   where created_at < now() - make_interval(days => p_days)
     and exists (select 1 from attempt_audio where attempt_id = attempts.id);
  delete from attempt_audio au using attempts a
   where a.id = au.attempt_id and a.created_at < now() - make_interval(days => p_days);
  get diagnostics n_old = row_count;

  insert into audio_trash (path)
  select o.name from storage.objects o
   where o.bucket_id = 'speaking-audio' and o.created_at < now() - interval '3 hours'
     and not exists (select 1 from attempt_audio au where au.path = o.name)
  on conflict do nothing;
  get diagnostics n_orph = row_count;

  select coalesce(sum((o.metadata->>'size')::bigint), 0) into tot from storage.objects o
   where o.bucket_id = 'speaking-audio' and exists (select 1 from attempt_audio au where au.path = o.name)
     and not exists (select 1 from audio_trash t where t.path = o.name);
  if tot > 900 * 1048576 then
    with s as (
      select o.name, sum((o.metadata->>'size')::bigint) over (order by o.created_at desc) as run
      from storage.objects o
      where o.bucket_id = 'speaking-audio' and exists (select 1 from attempt_audio au where au.path = o.name)
        and not exists (select 1 from audio_trash t where t.path = o.name)),
    gone as (select name from s where run > 800 * 1048576),
    upd as (update attempts set data = data || jsonb_build_object('audio_purged', true)
             where id in (select attempt_id from attempt_audio where path in (select name from gone)) returning 1)
    delete from attempt_audio where path in (select name from gone);
    get diagnostics n_big = row_count;
  end if;

  delete from audio_trash t
   where not exists (select 1 from storage.objects o where o.bucket_id = 'speaking-audio' and o.name = t.path);
  return jsonb_build_object('old', n_old, 'orphans', n_orph, 'over_limit', n_big);
end $$;
revoke all on function public.audio_cleanup(int) from public, anon, authenticated;

do $$
begin
  if to_regclass('storage.objects') is not null and to_regclass('storage.buckets') is not null then
    update storage.buckets set file_size_limit = 2097152 where id = 'speaking-audio';
    execute $p$drop policy if exists "speaking audio upload" on storage.objects$p$;
    execute $p$create policy "speaking audio upload" on storage.objects for insert to anon, authenticated
      with check (bucket_id = 'speaking-audio'
        and name ~ '^[A-Za-z0-9_-]{1,80}/[0-9]{1,2}-[A-Za-z0-9]{16,40}\.(webm|ogg|mp4|mp3|wav|aac)$'
        and cz_private.au_up_ok(name))$p$;
  end if;
  if to_regclass('public.attempt_audio') is not null
     and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'attempt_audio' and column_name = 'path') then
    execute 'create index if not exists attempt_audio_path on public.attempt_audio (path) where path is not null';
  end if;
end $$;

-- =====================================================================
-- 6. feedback boti: CEFR ZONE loyihasining oʻz funksiyasi
-- =====================================================================
-- (manzil saytdagi CLOUD_DEF va tools/cz_cloud.txt dagi CEFR ZONE loyihasi bilan bir xil)
update public.app_fb set fn_url = 'https://epsgyumoleqjxtngqhbl.supabase.co/functions/v1/student-bot'
 where id = 1 and fn_url is distinct from 'https://epsgyumoleqjxtngqhbl.supabase.co/functions/v1/student-bot';

-- =====================================================================
-- 7. ruxsatlar
-- =====================================================================
revoke all on function public.rate_add(text, int, bigint), public.att_ip(), public.adm_ip(), public.adm_ctr(text, int, boolean),
  public.adm_cnt(text), public.adm_bucket(text), public.adm_blocked(), public.adm_fail(text), public.admin_unlock(),
  public.auth_tid(text), public.st_check(uuid, text), public.st_may_claim(public.students),
  public.cz_num(jsonb, numeric, numeric), public.cz_opt(jsonb, numeric, numeric), public.cz_txt(jsonb, int), public.cz_name(jsonb, int),
  public.cz_scores(jsonb, boolean), public.cz_answers(jsonb), public.cz_att(jsonb, text, boolean)
  from public, anon, authenticated;
grant execute on function public.admin_unlock() to service_role;
revoke all on function public.teacher_ok(text), public.t_login(text, text), public.change_pw(text, text),
  public.student_join(text, text, text), public.t_student(text, uuid, text), public.submit_attempt(text, jsonb, jsonb),
  public.save_scores(text, text, jsonb), public.list_attempts(text), public.get_attempt(text, text) from public;
grant execute on function public.teacher_ok(text), public.t_login(text, text), public.change_pw(text, text),
  public.student_join(text, text, text), public.t_student(text, uuid, text), public.submit_attempt(text, jsonb, jsonb),
  public.save_scores(text, text, jsonb), public.list_attempts(text), public.get_attempt(text, text) to anon, authenticated;

-- =====================================================================
-- 8. holat (faqat oʻqiydi)
-- =====================================================================
select (select fn_url from public.app_fb where id = 1) as feedback_url,
       (select bot from public.app_fb where id = 1) as student_bot,
       (select count(*) from public.students where pin_hash is null) as pinsiz_oquvchilar,
       (select count(*) from public.students where pin_hash is null and pin_reset_at is null) as qayta_tiklash_kerak,
       'OK: xavfsizlik tuzatishlari qoʻllandi' as natija;
