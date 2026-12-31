-- =========================================================
-- امتداد قاعدة البيانات لمنصة مناقشات الماستر (memoire-master)
-- شغّل هذا الملف بعد schema.sql في Supabase -> SQL Editor -> New Query
-- =========================================================

-- 1. توسيع جدول profiles بحقول الطالب/الأستاذ
alter table public.profiles
  add column if not exists matricule text unique,
  add column if not exists department_code text,
  add column if not exists specialty text,
  add column if not exists grade text,
  add column if not exists date_naissance text;

create index if not exists idx_profiles_matricule on public.profiles (matricule);

-- 2. الأقسام
create table if not exists public.departments (
  id serial primary key,
  code text not null unique,
  name_ar text not null
);

insert into public.departments (code, name_ar)
values
  ('HIS', 'قسم التاريخ'),
  ('PHILO', 'قسم الفلسفة'),
  ('SIC', 'قسم علوم الإعلام والاتصال'),
  ('BIB', 'قسم علم المكتبات والتوثيق')
on conflict (code) do nothing;

-- 3. التخصصات
create table if not exists public.specialties (
  id serial primary key,
  department_code text not null references public.departments (code) on delete cascade,
  name_ar text not null,
  name_fr text not null unique
);

insert into public.specialties (department_code, name_ar, name_fr)
values
  ('HIS', 'تاريخ المغرب العربي المعاصر', 'Histoire du Maghreb contemporain'),
  ('HIS', 'تاريخ الحضارات القديمة', 'Histoire des civilisations antiques'),
  ('HIS', 'تاريخ الغرب الإسلامي في العصر الوسيط', 'Histoire de l''occident musulman au moyen âge'),
  ('PHILO', 'فلسفة عامة', 'Philosophie générale'),
  ('PHILO', 'فلسفة غربية معاصرة', 'Philosophie occidentale contemporaine'),
  ('SIC', 'سمعي بصري', 'Audiovisuel'),
  ('SIC', 'اتصال وعلاقات عامة', 'Communication et relations publiques'),
  ('SIC', 'صحافة مطبوعة وإلكترونية', 'Presse écrite et électronique')
on conflict (name_fr) do nothing;

-- 4. قاعات المناقشة
create table if not exists public.defense_rooms (
  id serial primary key,
  name text not null unique
);

insert into public.defense_rooms (name)
values
  ('قاعة المحاضرات الكبرى'),
  ('القاعة 01'),
  ('القاعة 02'),
  ('القاعة 03'),
  ('قاعة المناقشات - الجناح أ')
on conflict (name) do nothing;

-- 5. سجلات الطلبة (للتحقق من الدخول برقم التسجيل واستيراد CSV)
create table if not exists public.student_records (
  id uuid primary key default gen_random_uuid(),
  matricule text not null unique,
  nom text,
  prenom text,
  nom_ar text not null default '',
  prenom_ar text not null default '',
  birth_date_hash text not null,
  date_naissance text,
  specialty text,
  department_code text references public.departments (code) on delete set null,
  academic_year integer not null default 2026,
  profile_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_student_records_matricule on public.student_records (matricule);
create index if not exists idx_student_records_dep on public.student_records (department_code);

-- 6. مقترحات ومذكرات الماستر (بديل propos_mem)
create table if not exists public.thesis_proposals (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  student_matricule text,
  student_name text not null default '',
  binome_matricule text,
  binome_name text,
  title_ar text not null,
  title_en text default '',
  pdf_url text,
  pdf_path text,
  pdf_name text,
  supervisor_id uuid references public.profiles (id) on delete set null,
  supervisor_name text,
  department_code text references public.departments (code) on delete set null,
  specialty text,
  academic_year integer not null default 2026,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  response_note text not null default 'قيد المعالجة',
  share_enabled boolean not null default false,
  correction_done boolean not null default false,
  defense_authorized text not null default 'pending' check (defense_authorized in ('pending', 'true', 'false')),
  admin_valid boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_thesis_student_id on public.thesis_proposals (student_id);
create index if not exists idx_thesis_supervisor_id on public.thesis_proposals (supervisor_id);
create index if not exists idx_thesis_department on public.thesis_proposals (department_code);

-- 7. جلسات المناقشة واللجان والتقييم (بديل discussion)
create table if not exists public.thesis_discussions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null unique references public.thesis_proposals (id) on delete cascade,
  jury1_id uuid references public.profiles (id) on delete set null,
  jury1_name text,
  jury1_grade text,
  jury2_id uuid references public.profiles (id) on delete set null,
  jury2_name text,
  jury2_grade text,
  jury3_id uuid references public.profiles (id) on delete set null,
  jury3_name text,
  jury3_grade text,
  score_j2 numeric(4,2),
  score_j3 numeric(4,2),
  avg_memoire numeric(4,2),
  score_discussion numeric(4,2),
  final_score numeric(4,2),
  obs text,
  decision text not null default 'pending' check (decision in ('pending', 'true', 'false')),
  defense_date timestamptz,
  room_name text,
  share_enabled boolean not null default false,
  academic_year text not null default '2025 / 2026',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- تحديث avg_memoire و final_score تلقائياً عند التقييم
create or replace function public.compute_thesis_scores()
returns trigger
language plpgsql
as $$
begin
  if new.score_j2 is not null and new.score_j3 is not null then
    new.avg_memoire := round(((new.score_j2 + new.score_j3) / 2.0)::numeric, 2);
  end if;
  if new.avg_memoire is not null and new.score_discussion is not null then
    new.final_score := round((new.avg_memoire + new.score_discussion)::numeric, 2);
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_compute_thesis_scores on public.thesis_discussions;
create trigger trg_compute_thesis_scores
  before insert or update on public.thesis_discussions
  for each row execute procedure public.compute_thesis_scores();

-- =========================================================
-- تفعيل Row Level Security (RLS)
-- =========================================================
alter table public.departments enable row level security;
alter table public.specialties enable row level security;
alter table public.defense_rooms enable row level security;
alter table public.student_records enable row level security;
alter table public.thesis_proposals enable row level security;
alter table public.thesis_discussions enable row level security;

-- الجداول المرجعية قابلة للقراءة للمسجلين وتدار من المدير
create policy "Departments readable" on public.departments for select to authenticated using (true);
create policy "Specialties readable" on public.specialties for select to authenticated using (true);
create policy "Rooms readable" on public.defense_rooms for select to authenticated using (true);
create policy "Rooms managed by admin" on public.defense_rooms for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- student_records: يقرأها ويديرها المدير فقط (التحقق عند تسجيل الدخول يتم عبر service_role في API)
create policy "Student records admin only" on public.student_records for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- thesis_proposals
create policy "Proposals readable by authenticated" on public.thesis_proposals
  for select to authenticated
  using (
    public.is_admin()
    or student_id = auth.uid()
    or supervisor_id = auth.uid()
    or exists (
      select 1 from public.thesis_discussions d
      where d.proposal_id = thesis_proposals.id
        and (d.jury1_id = auth.uid() or d.jury2_id = auth.uid() or d.jury3_id = auth.uid())
    )
  );

create policy "Students can create own proposal" on public.thesis_proposals
  for insert to authenticated
  with check (student_id = auth.uid() or public.is_admin());

create policy "Proposal editable by owner supervisor or admin" on public.thesis_proposals
  for update to authenticated
  using (student_id = auth.uid() or supervisor_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() or supervisor_id = auth.uid() or public.is_admin());

create policy "Proposal deletable by admin" on public.thesis_proposals
  for delete to authenticated
  using (public.is_admin());

-- thesis_discussions
create policy "Discussions readable by related users" on public.thesis_discussions
  for select to authenticated
  using (
    public.is_admin()
    or jury1_id = auth.uid()
    or jury2_id = auth.uid()
    or jury3_id = auth.uid()
    or exists (
      select 1 from public.thesis_proposals p
      where p.id = thesis_discussions.proposal_id
        and (p.student_id = auth.uid() or p.supervisor_id = auth.uid())
    )
  );

create policy "Discussions manageable by admin or jury" on public.thesis_discussions
  for all to authenticated
  using (public.is_admin() or jury1_id = auth.uid() or jury2_id = auth.uid() or jury3_id = auth.uid())
  with check (public.is_admin() or jury1_id = auth.uid() or jury2_id = auth.uid() or jury3_id = auth.uid());

-- =========================================================
-- حاوية تخزين ملفات المذكرات (PDF)
-- =========================================================
insert into storage.buckets (id, name, public)
values ('theses', 'theses', true)
on conflict (id) do nothing;

create policy "Theses readable by authenticated"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'theses');

create policy "Students can upload own thesis pdf"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'theses'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Students or admin can delete thesis pdf"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'theses'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
