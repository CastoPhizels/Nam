-- ============================================================================
-- AZONAM 1.0 - SUPABASE DATABASE SCHEMA & ANTI-CHEAT RLS / RPC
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

-- 3. RPC: Lấy danh sách metadata đề thi an toàn hiển thị ở Trang chủ
--    TUYỆT ĐỐI KHÔNG trả về cột questions_json hay password_hash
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
  created_at timestamptz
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
    e.created_at
  from public.exams e
  order by e.created_at desc;
$$;

-- 4. RPC: Tra cứu metadata an toàn của 1 đề theo mã 6 ký tự (phục vụ link /exam/:shortCode)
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
  created_at timestamptz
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
    e.created_at
  from public.exams e
  where upper(e.short_code) = upper(trim(p_short_code))
  limit 1;
$$;

-- 5. RPC: Xác thực mật khẩu ở phía Server và chỉ trả về questions_json khi hợp lệ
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

-- 6. RPC: Đăng đề thi lên kho đề chung (tự băm mật khẩu bcrypt & sinh mã 6 ký tự duy nhất)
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

-- Cấp quyền gọi 4 hàm RPC cho client
grant execute on function public.get_public_exams() to anon, authenticated;
grant execute on function public.get_exam_by_code(text) to anon, authenticated;
grant execute on function public.unlock_exam(uuid, text) to anon, authenticated;
grant execute on function public.publish_exam(text, text, text, integer, jsonb, text) to anon, authenticated;
