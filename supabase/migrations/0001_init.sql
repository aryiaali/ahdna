-- =====================================================================
-- عهدنا — المخطط الأساسي
-- الحلقة (circle) = أنتِ وخطيبك. كل قراءة مربوطة بصاحبها وبالحلقة.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- الجداول ----------

create table public.circles (
  id           uuid primary key default gen_random_uuid(),
  name         text not null default 'عهدنا' check (char_length(name) between 1 and 40),
  invite_code  text not null unique,
  cycle_start  date not null default current_date,
  max_members  int  not null default 2 check (max_members between 2 and 10),
  created_by   uuid not null references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now()
);

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null default '' check (char_length(display_name) <= 30),
  avatar_path   text,
  circle_id     uuid references public.circles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.readings (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  circle_id   uuid not null references public.circles (id) on delete cascade,
  kind        text not null check (kind in ('ashura', 'ahd')),
  day         date not null,
  count       int  not null default 1 check (count between 1 and 100),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, kind, day)
);

create index readings_circle_day_idx on public.readings (circle_id, day desc);
create index profiles_circle_idx on public.profiles (circle_id);

-- ---------- دوال مساعدة ----------

-- حلقة المستخدم الحالي (security definer عشان ما تدخل في حلقة RLS)
create or replace function public.my_circle_id()
returns uuid language sql stable security definer set search_path = public as $$
  select circle_id from public.profiles where id = auth.uid()
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger readings_touch before update on public.readings
  for each row execute function public.touch_updated_at();

-- إنشاء ملف شخصي تلقائياً عند التسجيل
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'display_name', 30), ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- RPC: إنشاء حلقة / الانضمام / المغادرة ----------

create or replace function public.create_circle(p_name text default 'عهدنا')
returns public.circles language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_circle public.circles;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if (select circle_id from profiles where id = auth.uid()) is not null then
    raise exception 'already_in_circle';
  end if;
  loop
    -- 6 خانات بدون أحرف مربكة (0/O, 1/I)
    v_code := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
               from generate_series(1, 6));
    exit when not exists (select 1 from circles where invite_code = v_code);
  end loop;
  insert into circles (name, invite_code, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'عهدنا'), v_code, auth.uid())
  returning * into v_circle;
  update profiles set circle_id = v_circle.id where id = auth.uid();
  return v_circle;
end $$;

create or replace function public.join_circle(p_code text)
returns public.circles language plpgsql security definer set search_path = public as $$
declare
  v_circle public.circles;
  v_count int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if (select circle_id from profiles where id = auth.uid()) is not null then
    raise exception 'already_in_circle';
  end if;
  select * into v_circle from circles where invite_code = upper(trim(p_code)) for update;
  if not found then raise exception 'invalid_code'; end if;
  select count(*) into v_count from profiles where circle_id = v_circle.id;
  if v_count >= v_circle.max_members then raise exception 'circle_full'; end if;
  update profiles set circle_id = v_circle.id where id = auth.uid();
  return v_circle;
end $$;

create or replace function public.leave_circle()
returns void language plpgsql security definer set search_path = public as $$
declare v_circle uuid;
begin
  select circle_id into v_circle from profiles where id = auth.uid();
  if v_circle is null then return; end if;
  update profiles set circle_id = null where id = auth.uid();
  delete from readings where user_id = auth.uid() and circle_id = v_circle;
  -- احذف الحلقة إذا صارت فاضية
  delete from circles c where c.id = v_circle
    and not exists (select 1 from profiles p where p.circle_id = c.id);
end $$;

-- بدء أربعين جديدة لحلقتي
create or replace function public.restart_cycle(p_start date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_start is null or abs(p_start - current_date) > 2 then raise exception 'invalid_date'; end if;
  update circles set cycle_start = p_start where id = public.my_circle_id();
end $$;

revoke all on function public.create_circle(text), public.join_circle(text),
  public.leave_circle(), public.restart_cycle(date) from public, anon;
grant execute on function public.create_circle(text), public.join_circle(text),
  public.leave_circle(), public.restart_cycle(date), public.my_circle_id() to authenticated;

-- ---------- RLS ----------

alter table public.circles  enable row level security;
alter table public.profiles enable row level security;
alter table public.readings enable row level security;

-- الحلقات: تشوفين حلقتك بس. التعديل (الاسم) لأعضائها. الإنشاء عبر RPC فقط.
create policy circles_select on public.circles for select to authenticated
  using (id = public.my_circle_id());
create policy circles_update on public.circles for update to authenticated
  using (id = public.my_circle_id()) with check (id = public.my_circle_id());
revoke insert, update, delete on public.circles from authenticated, anon;
grant update (name) on public.circles to authenticated;

-- الملفات الشخصية: ملفك وملفات أعضاء حلقتك. تعدلين الاسم والصورة بس.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or (circle_id is not null and circle_id = public.my_circle_id()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from authenticated, anon;
grant update (display_name, avatar_path) on public.profiles to authenticated;

-- القراءات: الكل في الحلقة يشوف، وكل واحد يكتب قراءاته هو بس.
create policy readings_select on public.readings for select to authenticated
  using (circle_id = public.my_circle_id());
create policy readings_insert on public.readings for insert to authenticated
  with check (user_id = auth.uid() and circle_id = public.my_circle_id()
              and day between current_date - 2 and current_date + 1);
create policy readings_update on public.readings for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and circle_id = public.my_circle_id());
create policy readings_delete on public.readings for delete to authenticated
  using (user_id = auth.uid());

-- ---------- Realtime ----------

alter publication supabase_realtime add table public.readings, public.profiles, public.circles;
alter table public.readings replica identity full;

-- ---------- Storage: الصور الشخصية ----------
-- كل مستخدم يرفع داخل مجلد باسم معرّفه: avatars/<uid>/...

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
