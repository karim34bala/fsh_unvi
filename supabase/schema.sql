-- =========================================================
-- مخطط قاعدة البيانات لمنصة التواصل الجامعي (fsh_unvi)
-- انسخ هذا الملف وشغّله في Supabase -> SQL Editor -> New Query
-- =========================================================

-- 1. جدول الملفات الشخصية المرتبط بـ auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '',
  role text not null default 'student' check (role in ('admin', 'staff', 'student')),
  department text not null default 'العلوم الإنسانية',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. جدول المنشورات والإعلانات الإدارية
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  content text not null,
  category text not null default 'إداري' check (category in ('إداري', 'أكاديمي', 'عاجل', 'نشاط')),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. جدول المرفقات (صور وملفات)
create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  file_url text not null,
  file_path text not null,
  file_name text not null,
  file_type text not null,
  file_size bigint not null default 0,
  created_at timestamptz not null default now()
);

-- 4. جدول التعليقات والردود
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

-- فهارس لتحسين الأداء
create index if not exists idx_posts_created_at on public.posts (created_at desc);
create index if not exists idx_posts_category on public.posts (category);
create index if not exists idx_attachments_post_id on public.attachments (post_id);
create index if not exists idx_comments_post_id on public.comments (post_id);

-- =========================================================
-- دالة مساعدة للتحقق من كون المستخدم مديراً (admin)
-- =========================================================
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- =========================================================
-- Trigger لإنشاء صف في profiles تلقائياً عند تسجيل مستخدم جديد
-- =========================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, department, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'department', 'العلوم الإنسانية'),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- منع المستخدم العادي من تغيير دوره (role) بنفسه
create or replace function public.prevent_role_self_update()
returns trigger
language plpgsql
as $$
begin
  if new.role <> old.role and not public.is_admin() then
    -- السماح بالتعديل فقط عبر service_role (حيث auth.uid() يكون null)
    if auth.uid() is not null then
      raise exception 'غير مسموح بتغيير الصلاحية إلا من طرف مدير النظام';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_self_update on public.profiles;
create trigger trg_prevent_role_self_update
  before update on public.profiles
  for each row execute procedure public.prevent_role_self_update();

-- =========================================================
-- تفعيل Row Level Security (RLS)
-- =========================================================
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.attachments enable row level security;
alter table public.comments enable row level security;

-- سياسات profiles
create policy "Profiles readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- سياسات posts
create policy "Posts readable by authenticated users"
  on public.posts for select
  to authenticated
  using (true);

create policy "Authenticated users can create posts"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = author_id);

create policy "Author or admin can update posts"
  on public.posts for update
  to authenticated
  using (auth.uid() = author_id or public.is_admin())
  with check (auth.uid() = author_id or public.is_admin());

create policy "Author or admin can delete posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = author_id or public.is_admin());

-- سياسات attachments
create policy "Attachments readable by authenticated users"
  on public.attachments for select
  to authenticated
  using (true);

create policy "Authenticated users can add attachments to own posts"
  on public.attachments for insert
  to authenticated
  with check (
    exists (
      select 1 from public.posts
      where id = post_id and (author_id = auth.uid() or public.is_admin())
    )
  );

create policy "Post author or admin can delete attachments"
  on public.attachments for delete
  to authenticated
  using (
    exists (
      select 1 from public.posts
      where id = post_id and (author_id = auth.uid() or public.is_admin())
    )
  );

-- سياسات comments
create policy "Comments readable by authenticated users"
  on public.comments for select
  to authenticated
  using (true);

create policy "Authenticated users can insert comments"
  on public.comments for insert
  to authenticated
  with check (auth.uid() = author_id);

create policy "Author or admin can delete comments"
  on public.comments for delete
  to authenticated
  using (auth.uid() = author_id or public.is_admin());

-- =========================================================
-- إعداد حاويات التخزين (Supabase Storage Buckets)
-- =========================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('post-attachments', 'post-attachments', true)
on conflict (id) do nothing;

-- سياسات التخزين لـ avatars
create policy "Avatar images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- سياسات التخزين لـ post-attachments
create policy "Post attachments are publicly readable"
  on storage.objects for select
  using (bucket_id = 'post-attachments');

create policy "Authenticated users can upload post attachments"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users or admin can delete own post attachments"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-attachments'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- =========================================================
-- لتعيين أول حساب كمدير (admin)، استبدل البريد الإلكتروني وشغّل:
-- update public.profiles set role = 'admin' where email = 'admin@university.edu';
-- =========================================================
