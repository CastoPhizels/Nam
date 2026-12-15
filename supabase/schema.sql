-- ============================================================================
-- AZONAM 1.1 - SUPABASE DATABASE SCHEMA & ANTI-CHEAT RLS / RPC / ADMIN DELETE
-- Hướng dẫn: Sao chép toàn bộ nội dung file này và chạy (Run) trong
--            Supabase Dashboard -> SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- 1. Bảng lưu trữ đề thi
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  short_code text not null unique check (char_length(short_code) = 6),
  title text not null check (char_length(trim(title)) > 0),
  subject text not null default 'Tổng hợp',
  author_name text not null default 'Ẩn danh',
  time_limit_minutes integer not null default 45 check (time_limit_minutes > 0 and time_limit_minutes <= 300),
  password_hash text null,
  questions_json jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_exams_short_code on public.exams (upper(short_code));
create index if not exists idx_exams_subject on public.exams (subject);
create index if not exists idx_exams_created_at on public.exams (created_at desc);

-- 2. Bật Row Level Security & Chặn hoàn toàn quyền SELECT trực tiếp từ trình duyệt
--    (Ngăn người dùng mở DevTools F12 gọi REST API đọc trộm cột questions_json)
alter table public.exams enable row level security;

revoke all on table public.exams from anon, authenticated;

-- 3. Bảng cấu hình mật khẩu Admin khóa kín (chỉ thao tác qua RPC / SQL Editor)
create table if not exists public.admin_settings (
  id integer primary key default 1 check (id = 1),
  password_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.admin_settings enable row level security;
revoke all on table public.admin_settings from public, anon, authenticated;

-- 4. Hàm cài đặt / đổi mật khẩu Admin (CHỈ chạy trực tiếp trong Supabase SQL Editor)
create or replace function public.set_admin_password(p_plain_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_plain_password is null or length(trim(p_plain_password)) < 4 then
    raise exception 'ADMIN_PASSWORD_TOO_SHORT'
      using hint = 'Mật khẩu Admin phải có ít nhất 4 ký tự.';
  end if;

  insert into public.admin_settings (id, password_hash, updated_at)
  values (
    1,
    extensions.crypt(trim(p_plain_password), extensions.gen_salt('bf')),
    now()
  )
  on conflict (id) do update
    set password_hash = excluded.password_hash,
        updated_at = now();
end;
$$;

-- Khóa tuyệt đối hàm set_admin_password khỏi client trình duyệt
revoke all on function public.set_admin_password(text) from public, anon, authenticated;

-- 5. RPC: Lấy danh sách metadata đề thi an toàn hiển thị ở Trang chủ
--    TUYỆT ĐỐI KHÔNG trả về cột questions_json hay password_hash
drop function if exists public.get_public_exams();

create or replace function public.get_public_exams()
returns table (
  id uuid,
  short_code text,
  title text,
  subject text,
  author_name text,
  time_limit_minutes integer,
  is_locked boolean,
  question_count integer,
  created_at timestamptz,
  category text,
  group_name text
)
language sql
security definer
set search_path = public
as $$
  select
    e.id,
    e.short_code,
    e.title,
    e.subject,
    e.author_name,
    e.time_limit_minutes,
    (e.password_hash is not null) as is_locked,
    coalesce(jsonb_array_length(e.questions_json -> 'questions'), 0) as question_count,
    e.created_at,
    nullif(trim(e.questions_json ->> 'category'), '') as category,
    nullif(trim(e.questions_json ->> 'groupName'), '') as group_name
  from public.exams e
  order by e.created_at desc;
$$;

-- 6. RPC: Tra cứu metadata an toàn của 1 đề theo mã 6 ký tự (phục vụ link /exam/:shortCode)
drop function if exists public.get_exam_by_code(text);

create or replace function public.get_exam_by_code(p_short_code text)
returns table (
  id uuid,
  short_code text,
  title text,
  subject text,
  author_name text,
  time_limit_minutes integer,
  is_locked boolean,
  question_count integer,
  created_at timestamptz,
  category text,
  group_name text
)
language sql
security definer
set search_path = public
as $$
  select
    e.id,
    e.short_code,
    e.title,
    e.subject,
    e.author_name,
    e.time_limit_minutes,
    (e.password_hash is not null) as is_locked,
    coalesce(jsonb_array_length(e.questions_json -> 'questions'), 0) as question_count,
    e.created_at,
    nullif(trim(e.questions_json ->> 'category'), '') as category,
    nullif(trim(e.questions_json ->> 'groupName'), '') as group_name
  from public.exams e
  where upper(e.short_code) = upper(trim(p_short_code))
  limit 1;
$$;

-- 7. RPC: Xác thực mật khẩu ở phía Server và chỉ trả về questions_json khi hợp lệ
create or replace function public.unlock_exam(
  p_exam_id uuid,
  p_password text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exam public.exams%rowtype;
begin
  select * into v_exam
  from public.exams
  where id = p_exam_id;

  if not found then
    raise exception 'EXAM_NOT_FOUND' using hint = 'Không tìm thấy đề thi này.';
  end if;

  -- Đề công khai không đặt mật khẩu
  if v_exam.password_hash is null then
    return v_exam.questions_json;
  end if;

  -- Đề có đặt mật khẩu -> kiểm tra bcrypt hash phía server
  if p_password is null or trim(p_password) = '' then
    raise exception 'PASSWORD_REQUIRED' using hint = 'Đề thi này yêu cầu mật khẩu.';
  end if;

  if v_exam.password_hash = extensions.crypt(p_password, v_exam.password_hash) then
    return v_exam.questions_json;
  else
    raise exception 'INVALID_PASSWORD' using hint = 'Mật khẩu không chính xác.';
  end if;
end;
$$;

-- 8. RPC: Đăng đề thi lên kho đề chung (tự băm mật khẩu bcrypt & sinh mã 6 ký tự duy nhất)
create or replace function public.publish_exam(
  p_title text,
  p_subject text,
  p_author_name text,
  p_time_limit_minutes integer,
  p_questions_json jsonb,
  p_password text default null
)
returns table (
  id uuid,
  short_code text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_hash text := null;
  v_id uuid;
  v_attempt integer := 0;
begin
  if p_password is not null and length(trim(p_password)) > 0 then
    v_hash := extensions.crypt(p_password, extensions.gen_salt('bf'));
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(v_chars, floor(random() * length(v_chars) + 1)::int, 1);
    end loop;

    begin
      insert into public.exams (
        short_code,
        title,
        subject,
        author_name,
        time_limit_minutes,
        password_hash,
        questions_json
      )
      values (
        v_code,
        trim(p_title),
        coalesce(nullif(trim(p_subject), ''), 'Tổng hợp'),
        coalesce(nullif(trim(p_author_name), ''), 'Ẩn danh'),
        greatest(1, least(300, coalesce(p_time_limit_minutes, 45))),
        v_hash,
        p_questions_json
      )
      returning exams.id into v_id;

      exit;
    exception
      when unique_violation then
        if v_attempt >= 12 then
          raise exception 'SHORT_CODE_GENERATION_FAILED';
        end if;
    end;
  end loop;

  return query select v_id, v_code;
end;
$$;

-- 9. RPC: Xóa đề thi trên Kho chung sau khi xác thực mật khẩu Admin phía Server
create or replace function public.delete_cloud_exam(
  p_exam_id uuid,
  p_admin_password text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select password_hash into v_hash
  from public.admin_settings
  where id = 1;

  if not found or v_hash is null then
    raise exception 'ADMIN_NOT_CONFIGURED'
      using hint = 'Chưa thiết lập mật khẩu Admin trong Supabase.';
  end if;

  if p_admin_password is null or trim(p_admin_password) = '' then
    raise exception 'ADMIN_PASSWORD_REQUIRED'
      using hint = 'Vui lòng nhập mật khẩu Admin.';
  end if;

  if v_hash <> extensions.crypt(trim(p_admin_password), v_hash) then
    raise exception 'INVALID_ADMIN_PASSWORD'
      using hint = 'Mật khẩu Admin không chính xác.';
  end if;

  delete from public.exams where id = p_exam_id;
  if not found then
    raise exception 'EXAM_NOT_FOUND'
      using hint = 'Không tìm thấy đề thi này trên kho chung.';
  end if;

  return true;
end;
$$;

-- Cấp quyền gọi các hàm RPC công khai cho client
grant execute on function public.get_public_exams() to anon, authenticated;
grant execute on function public.get_exam_by_code(text) to anon, authenticated;
grant execute on function public.unlock_exam(uuid, text) to anon, authenticated;
grant execute on function public.publish_exam(text, text, text, integer, jsonb, text) to anon, authenticated;
grant execute on function public.delete_cloud_exam(uuid, text) to anon, authenticated;

-- ============================================================================
-- Bước cài đặt mật khẩu Admin (chỉ chạy riêng trong Supabase SQL Editor, không lưu vào Git):
-- select public.set_admin_password('NHAP_MAT_KHAU_ADMIN_CUA_BAN');
-- ============================================================================
