-- CFreeder: Supabase schema
-- รันไฟล์นี้ทั้งไฟล์ใน Supabase Dashboard > SQL Editor (ครั้งเดียว)

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users on delete cascade,
  username   text unique not null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare base text; uname text; n int := 0;
begin
  base := lower(regexp_replace(
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    '[^a-zA-Z0-9_.-]', '', 'g'));
  if base = '' then base := 'user'; end if;
  uname := base;
  while exists (select 1 from public.profiles where username = uname) loop
    n := n + 1; uname := base || n;
  end loop;
  insert into public.profiles (user_id, username) values (new.id, uname);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------- devices
create table if not exists public.devices (
  id              uuid primary key default gen_random_uuid(),
  device_code     text unique not null,
  owner_id        uuid unique references auth.users on delete set null, -- 1 คน = 1 เครื่อง
  tz              text not null default 'Asia/Bangkok',
  wifi_ssid       text,
  wifi_rssi       int,
  last_seen       timestamptz,          -- บอร์ดหลักติดต่อล่าสุด
  cam_last_seen   timestamptz,          -- ESP32-CAM ติดต่อล่าสุด
  cam_frame_at    timestamptz,          -- เวลาภาพล่าสุด
  food_level      text check (food_level in ('full','half','low','empty')),
  food_level_at   timestamptz,
  max_per_feed    int not null default 30  check (max_per_feed between 5 and 200),
  max_per_day     int not null default 100 check (max_per_day between 5 and 1000),
  created_at      timestamptz not null default now()
);

-- รหัสลับของบอร์ด แยกตาราง ไม่มี policy = ผู้ใช้อ่านไม่ได้
create table if not exists public.device_secrets (
  device_id   uuid primary key references public.devices on delete cascade,
  pair_code   text not null,
  secret_hash text not null
);

-- --------------------------------------------------------------- schedules
create table if not exists public.schedules (
  id         uuid primary key default gen_random_uuid(),
  device_id  uuid not null references public.devices on delete cascade,
  at_time    time not null,
  days       smallint[] not null default '{0,1,2,3,4,5,6}', -- 0=อาทิตย์ ... 6=เสาร์
  grams      int not null check (grams between 5 and 200),
  enabled    boolean not null default true,
  created_at timestamptz not null default now(),
  unique (device_id, at_time)
);

-- ---------------------------------------------------------------- commands
create table if not exists public.commands (
  id         uuid primary key default gen_random_uuid(),
  device_id  uuid not null references public.devices on delete cascade,
  kind       text not null check (kind in ('feed','water')),
  amount     int  not null check (amount > 0),         -- feed = กรัม, water = ml
  status     text not null default 'pending'
             check (status in ('pending','dispensing','done','failed','expired')),
  error      text,
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists commands_device_idx on public.commands (device_id, created_at desc);

-- ---------------------------------------------------------------- feed_log
create table if not exists public.feed_log (
  id            uuid primary key default gen_random_uuid(),
  device_id     uuid not null references public.devices on delete cascade,
  kind          text not null check (kind in ('feed','water')),
  amount        int  not null,
  source        text not null check (source in ('manual','schedule')),
  status        text not null check (status in ('success','failed','missed')),
  note          text,
  command_id    uuid,
  schedule_id   uuid references public.schedules on delete set null,
  scheduled_for timestamptz,
  at            timestamptz not null default now(),
  unique (schedule_id, scheduled_for)
);
create index if not exists feed_log_device_idx on public.feed_log (device_id, at desc);

-- คำสั่งมือที่จบแล้ว -> เขียนประวัติอัตโนมัติ
create or replace function public.log_finished_command() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('done','failed') and old.status is distinct from new.status then
    insert into public.feed_log (device_id, kind, amount, source, status, note, command_id)
    values (new.device_id, new.kind, new.amount, 'manual',
            case when new.status = 'done' then 'success' else 'failed' end,
            new.error, new.id);
  end if;
  return new;
end $$;

drop trigger if exists commands_log on public.commands;
create trigger commands_log after update of status on public.commands
  for each row execute function public.log_finished_command();

-- ------------------------------------------------------------------- RLS
alter table public.profiles       enable row level security;
alter table public.devices        enable row level security;
alter table public.device_secrets enable row level security;
alter table public.schedules      enable row level security;
alter table public.commands       enable row level security;
alter table public.feed_log       enable row level security;

create or replace function public.owner_device_id() returns uuid
language sql stable security definer set search_path = public as
$$ select id from public.devices where owner_id = auth.uid() $$;

drop policy if exists profiles_own   on public.profiles;
drop policy if exists devices_own    on public.devices;
drop policy if exists devices_update on public.devices;
drop policy if exists schedules_own  on public.schedules;
drop policy if exists commands_read  on public.commands;
drop policy if exists feed_log_read  on public.feed_log;

create policy profiles_own   on public.profiles for select to authenticated using (user_id = auth.uid());
create policy devices_own    on public.devices  for select to authenticated using (owner_id = auth.uid());
create policy devices_update on public.devices  for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy schedules_own  on public.schedules for all to authenticated
  using (device_id = public.owner_device_id()) with check (device_id = public.owner_device_id());
create policy commands_read  on public.commands for select to authenticated using (device_id = public.owner_device_id());
create policy feed_log_read  on public.feed_log for select to authenticated using (device_id = public.owner_device_id());

-- ผู้ใช้แก้ได้เฉพาะขีดจำกัดของเครื่อง; ที่เหลือแก้ผ่านฟังก์ชันเท่านั้น
revoke all on public.devices, public.device_secrets, public.commands, public.feed_log, public.profiles from anon;
revoke insert, delete on public.devices, public.commands, public.feed_log, public.profiles from authenticated;
revoke all on public.device_secrets from authenticated;
revoke update on public.devices from authenticated;
grant  update (max_per_feed, max_per_day) on public.devices to authenticated;

-- ------------------------------------------------------- ฟังก์ชันฝั่งผู้ใช้
create or replace function public.request_command(p_kind text, p_amount int) returns uuid
language plpgsql security definer set search_path = public as $$
declare d public.devices; total int; cid uuid; day_start timestamptz;
begin
  select * into d from public.devices where owner_id = auth.uid();
  if d.id is null then raise exception 'no_device'; end if;
  if d.last_seen is null or d.last_seen < now() - interval '90 seconds' then
    raise exception 'device_offline';
  end if;

  update public.commands set status = 'expired', updated_at = now()
   where device_id = d.id and status = 'pending' and created_at < now() - interval '60 seconds';

  if exists (select 1 from public.commands
              where device_id = d.id and status in ('pending','dispensing')
                and updated_at > now() - interval '120 seconds') then
    raise exception 'busy';
  end if;

  if p_kind = 'feed' then
    if p_amount < 5 or p_amount > d.max_per_feed then raise exception 'over_feed_limit'; end if;
    day_start := date_trunc('day', now() at time zone d.tz) at time zone d.tz;
    select coalesce(sum(amount), 0) into total from public.feed_log
     where device_id = d.id and kind = 'feed' and status = 'success' and at >= day_start;
    if total + p_amount > d.max_per_day then raise exception 'over_day_limit'; end if;
  elsif p_kind = 'water' then
    if p_amount < 10 or p_amount > 500 then raise exception 'bad_amount'; end if;
  else
    raise exception 'bad_kind';
  end if;

  insert into public.commands (device_id, kind, amount, created_by)
  values (d.id, p_kind, p_amount, auth.uid()) returning id into cid;
  return cid;
end $$;

create or replace function public.pair_device(p_code text, p_pair text) returns void
language plpgsql security definer set search_path = public as $$
declare did uuid;
begin
  select d.id into did from public.devices d
    join public.device_secrets s on s.device_id = d.id
   where d.device_code = upper(trim(p_code)) and s.pair_code = trim(p_pair) and d.owner_id is null;
  if did is null then raise exception 'pair_failed'; end if;
  begin
    update public.devices set owner_id = auth.uid() where id = did;
  exception when unique_violation then
    raise exception 'already_paired';
  end;
end $$;

create or replace function public.unpair_device() returns void
language sql security definer set search_path = public as
$$ update public.devices set owner_id = null where owner_id = auth.uid() $$;

-- ล็อกอินด้วยชื่อผู้ใช้: คืนอีเมลของชื่อนั้น (ข้อแลกเปลี่ยน: ผู้ที่เดาชื่อผู้ใช้ได้จะเห็นอีเมล)
create or replace function public.login_email(p_username text) returns text
language sql stable security definer set search_path = public as
$$ select u.email::text from auth.users u join public.profiles p on p.user_id = u.id
    where p.username = lower(trim(p_username)) $$;

-- ------------------------------------------------------ ฟังก์ชันฝั่งบอร์ด
create or replace function public._device_auth(p_code text, p_secret text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare did uuid;
begin
  select d.id into did from public.devices d
    join public.device_secrets s on s.device_id = d.id
   where d.device_code = upper(trim(p_code))
     and s.secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex');
  if did is null then raise exception 'unauthorized'; end if;
  return did;
end $$;

-- บอร์ดเรียกทุก 2-3 วินาที: ส่งสถานะขึ้น, รับคำสั่งที่รอ + ตารางเวลา + เวลาท้องถิ่น
create or replace function public.device_sync(
  p_code text, p_secret text, p_ssid text default null, p_rssi int default null, p_food text default null
) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare did uuid; z text;
begin
  did := public._device_auth(p_code, p_secret);
  update public.devices set
    last_seen = now(),
    wifi_ssid = coalesce(p_ssid, wifi_ssid),
    wifi_rssi = coalesce(p_rssi, wifi_rssi),
    food_level = coalesce(p_food, food_level),
    food_level_at = case when p_food is null then food_level_at else now() end
  where id = did returning tz into z;

  update public.commands set status = 'expired', updated_at = now()
   where device_id = did and status = 'pending' and created_at < now() - interval '60 seconds';

  return jsonb_build_object(
    'commands', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'amount', amount)), '[]'::jsonb)
                   from public.commands where device_id = did and status = 'pending'),
    'schedules', (select coalesce(jsonb_agg(jsonb_build_object(
                    'id', id, 'time', to_char(at_time, 'HH24:MI'), 'days', days, 'grams', grams)), '[]'::jsonb)
                    from public.schedules where device_id = did and enabled),
    'local', jsonb_build_object(
      'date', to_char(now() at time zone z, 'YYYY-MM-DD'),
      'time', to_char(now() at time zone z, 'HH24:MI:SS'),
      'dow',  extract(dow from now() at time zone z)::int));
end $$;

create or replace function public.device_command_update(
  p_code text, p_secret text, p_cmd uuid, p_status text, p_error text default null
) returns void language plpgsql security definer set search_path = public, extensions as $$
declare did uuid;
begin
  did := public._device_auth(p_code, p_secret);
  if p_status not in ('dispensing','done','failed') then raise exception 'bad_status'; end if;
  update public.commands set status = p_status, error = p_error, updated_at = now()
   where id = p_cmd and device_id = did and status in ('pending','dispensing');
end $$;

-- บอร์ดรายงานผลรอบตามเวลา (ซ้ำรอบเดิมของวันเดียวกัน = ไม่บันทึกซ้ำ, คืน false)
create or replace function public.device_log_schedule(
  p_code text, p_secret text, p_schedule uuid, p_status text, p_note text default null
) returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare did uuid; s public.schedules; z text; sf timestamptz; n int;
begin
  did := public._device_auth(p_code, p_secret);
  if p_status not in ('success','failed') then raise exception 'bad_status'; end if;
  select * into s from public.schedules where id = p_schedule and device_id = did;
  if s.id is null then raise exception 'no_schedule'; end if;
  select tz into z from public.devices where id = did;
  sf := ((now() at time zone z)::date + s.at_time) at time zone z;
  insert into public.feed_log (device_id, kind, amount, source, status, note, schedule_id, scheduled_for)
  values (did, 'feed', s.grams, 'schedule', p_status, p_note, s.id, sf)
  on conflict (schedule_id, scheduled_for) do nothing;
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- กล้องอัปโหลดภาพเสร็จ -> เรียกอันนี้ (หรือบอร์ดหลักเรียกแทนก็ได้)
create or replace function public.device_cam_seen(p_code text, p_secret text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare did uuid;
begin
  did := public._device_auth(p_code, p_secret);
  update public.devices set cam_last_seen = now(), cam_frame_at = now() where id = did;
end $$;

-- ตรวจรอบที่พลาด (เครื่องออฟไลน์ตอนถึงเวลา) ตั้งให้รันทุก 5 นาทีด้วย pg_cron (ดู README)
create or replace function public.mark_missed_schedules() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.feed_log (device_id, kind, amount, source, status, note, schedule_id, scheduled_for)
  select s.device_id, 'feed', s.grams, 'schedule', 'missed', 'device_offline', s.id,
         ((now() at time zone d.tz)::date + s.at_time) at time zone d.tz
    from public.schedules s join public.devices d on d.id = s.device_id
   where s.enabled
     and extract(dow from (now() at time zone d.tz))::int = any (s.days)
     and ((now() at time zone d.tz)::date + s.at_time) < (now() at time zone d.tz) - interval '10 minutes'
     and ((now() at time zone d.tz)::date + s.at_time) at time zone d.tz > s.created_at
  on conflict (schedule_id, scheduled_for) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- ลงทะเบียนบอร์ดใหม่ (รันเองใน SQL Editor เท่านั้น ไม่เปิดให้ผู้ใช้)
create or replace function public.register_device(p_code text, p_pair text, p_secret text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare did uuid;
begin
  insert into public.devices (device_code) values (upper(trim(p_code))) returning id into did;
  insert into public.device_secrets (device_id, pair_code, secret_hash)
  values (did, trim(p_pair), encode(extensions.digest(p_secret, 'sha256'), 'hex'));
  return did;
end $$;

-- สิทธิ์การเรียกฟังก์ชัน
revoke all on function public.request_command(text, int), public.pair_device(text, text),
  public.unpair_device(), public.login_email(text), public._device_auth(text, text),
  public.device_sync(text, text, text, int, text), public.device_command_update(text, text, uuid, text, text),
  public.device_log_schedule(text, text, uuid, text, text), public.device_cam_seen(text, text),
  public.mark_missed_schedules(), public.register_device(text, text, text),
  public.owner_device_id() from public;

grant execute on function public.request_command(text, int), public.pair_device(text, text),
  public.unpair_device(), public.owner_device_id() to authenticated;
grant execute on function public.login_email(text) to anon, authenticated;
grant execute on function public.device_sync(text, text, text, int, text),
  public.device_command_update(text, text, uuid, text, text),
  public.device_log_schedule(text, text, uuid, text, text),
  public.device_cam_seen(text, text) to anon, authenticated;

-- --------------------------------------------------------------- Realtime
do $$ begin
  alter publication supabase_realtime add table public.devices;
  alter publication supabase_realtime add table public.commands;
  alter publication supabase_realtime add table public.feed_log;
  alter publication supabase_realtime add table public.schedules;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- Storage
-- ภาพกล้อง: bucket ส่วนตัว, ผู้ใช้เห็นเฉพาะโฟลเดอร์ของเครื่องตัวเอง
insert into storage.buckets (id, name, public) values ('cam', 'cam', false) on conflict (id) do nothing;

drop policy if exists "cam read own"       on storage.objects;
drop policy if exists "cam device insert"  on storage.objects;
drop policy if exists "cam device update"  on storage.objects;

create policy "cam read own" on storage.objects for select to authenticated
  using (bucket_id = 'cam'
         and (storage.foldername(name))[1] = (select device_code from public.devices where owner_id = auth.uid()));
create policy "cam device insert" on storage.objects for insert to anon
  with check (bucket_id = 'cam' and name ~ '^[A-Z0-9-]{3,32}/latest\.jpg$');
create policy "cam device update" on storage.objects for update to anon
  using (bucket_id = 'cam' and name ~ '^[A-Z0-9-]{3,32}/latest\.jpg$')
  with check (bucket_id = 'cam' and name ~ '^[A-Z0-9-]{3,32}/latest\.jpg$');
