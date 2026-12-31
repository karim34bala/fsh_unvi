export const DEMO_DEPARTMENTS = [
  { code: 'HIS', name_ar: 'قسم التاريخ' },
  { code: 'PHILO', name_ar: 'قسم الفلسفة' },
  { code: 'SIC', name_ar: 'قسم علوم الإعلام والاتصال' },
];

export const DEMO_SPECIALTIES = [
  { department_code: 'HIS', name_ar: 'تاريخ المغرب العربي المعاصر', name_fr: 'Histoire du Maghreb contemporain' },
  { department_code: 'HIS', name_ar: 'تاريخ الحضارات القديمة', name_fr: 'Histoire des civilisations antiques' },
  { department_code: 'HIS', name_ar: 'تاريخ الغرب الإسلامي في العصر الوسيط', name_fr: "Histoire de l'occident musulman au moyen âge" },
  { department_code: 'PHILO', name_ar: 'فلسفة عامة', name_fr: 'Philosophie générale' },
  { department_code: 'PHILO', name_ar: 'فلسفة غربية معاصرة', name_fr: 'Philosophie occidentale contemporaine' },
  { department_code: 'SIC', name_ar: 'سمعي بصري', name_fr: 'Audiovisuel' },
  { department_code: 'SIC', name_ar: 'اتصال وعلاقات عامة', name_fr: 'Communication et relations publiques' },
  { department_code: 'SIC', name_ar: 'صحافة مطبوعة وإلكترونية', name_fr: 'Presse écrite et électronique' },
];

export const DEMO_ROOMS = [
  { id: 1, name: 'قاعة المحاضرات الكبرى' },
  { id: 2, name: 'القاعة 01' },
  { id: 3, name: 'القاعة 02' },
  { id: 4, name: 'القاعة 03' },
  { id: 5, name: 'قاعة المناقشات - الجناح أ' },
];

export const DEMO_PROFS = [
  { id: 'demo-staff-1', full_name: 'أ. سارة بن علي', department_code: 'HIS', grade: 'أستاذ التعليم العالي' },
  { id: 'demo-prof-2', full_name: 'د. محمد الأمين بوعلام', department_code: 'HIS', grade: 'أستاذ محاضر أ' },
  { id: 'demo-prof-3', full_name: 'د. فاطمة الزهراء قاسم', department_code: 'HIS', grade: 'أستاذ محاضر ب' },
  { id: 'demo-prof-4', full_name: 'د. رشيد حداد', department_code: 'SIC', grade: 'أستاذ التعليم العالي' },
  { id: 'demo-prof-5', full_name: 'د. نادية منصوري', department_code: 'PHILO', grade: 'أستاذ محاضر أ' },
];

export const PROPOSAL_STATUS_LABELS = {
  pending: 'قيد المعالجة',
  accepted: 'مقبول',
  rejected: 'مرفوض',
};

export const DEMO_PROPOSALS = [
  {
    id: 'prop-1',
    student_id: 'demo-student-1',
    student_matricule: '202331233001',
    student_name: 'يوسف عمراني',
    binome_matricule: '202331233014',
    binome_name: 'أمين بن سالم',
    title_ar: 'الصحافة الجزائرية ودورها في الحركة الوطنية (1920-1954)',
    title_en: 'Algerian Press and its Role in the National Movement (1920-1954)',
    pdf_url: null,
    pdf_name: 'memoire_omrani_2026.pdf',
    supervisor_id: 'demo-staff-1',
    supervisor_name: 'أ. سارة بن علي',
    department_code: 'HIS',
    specialty: 'تاريخ المغرب العربي المعاصر',
    academic_year: 2026,
    status: 'accepted',
    response_note: 'موضوع مهم، يرجى التركيز على الأرشيف الوطني.',
    share_enabled: true,
    correction_done: true,
    defense_authorized: 'true',
    admin_valid: true,
    discussion: {
      id: 'disc-1',
      proposal_id: 'prop-1',
      jury1_id: 'demo-staff-1',
      jury1_name: 'أ. سارة بن علي',
      jury1_grade: 'أستاذ التعليم العالي',
      jury2_id: 'demo-prof-2',
      jury2_name: 'د. محمد الأمين بوعلام',
      jury2_grade: 'أستاذ محاضر أ',
      jury3_id: 'demo-prof-3',
      jury3_name: 'د. فاطمة الزهراء قاسم',
      jury3_grade: 'أستاذ محاضر ب',
      score_j2: 7.0,
      score_j3: 7.5,
      avg_memoire: 7.25,
      score_discussion: 10.0,
      final_score: 17.25,
      obs: '',
      decision: 'true',
      defense_date: '2026-06-15T09:30:00',
      room_name: 'قاعة المحاضرات الكبرى',
      share_enabled: true,
      academic_year: '2025 / 2026',
    },
  },
  {
    id: 'prop-2',
    student_id: 'demo-student-2',
    student_matricule: '202331234008',
    student_name: 'مريم بن يوسف',
    binome_matricule: null,
    binome_name: null,
    title_ar: 'التحول الرقمي في المؤسسات الإعلامية الجزائرية',
    title_en: 'Digital Transformation in Algerian Media Institutions',
    pdf_url: null,
    pdf_name: null,
    supervisor_id: 'demo-prof-4',
    supervisor_name: 'د. رشيد حداد',
    department_code: 'SIC',
    specialty: 'صحافة مطبوعة وإلكترونية',
    academic_year: 2026,
    status: 'pending',
    response_note: 'قيد المعالجة',
    share_enabled: false,
    correction_done: false,
    defense_authorized: 'pending',
    admin_valid: false,
    discussion: null,
  },
  {
    id: 'prop-3',
    student_id: 'demo-student-3',
    student_matricule: '202331235012',
    student_name: 'حمزة زغبي',
    binome_matricule: null,
    binome_name: null,
    title_ar: 'مفهوم العدالة في الفلسفة المعاصرة بين جون رولز وأمارتيا صن',
    title_en: 'The Concept of Justice in Contemporary Philosophy',
    pdf_url: null,
    pdf_name: 'memoire_zoghbi.pdf',
    supervisor_id: 'demo-prof-5',
    supervisor_name: 'د. نادية منصوري',
    department_code: 'PHILO',
    specialty: 'فلسفة غربية معاصرة',
    academic_year: 2026,
    status: 'accepted',
    response_note: 'مقبول مع إضافة فصل تطبيقي.',
    share_enabled: true,
    correction_done: false,
    defense_authorized: 'pending',
    admin_valid: false,
    discussion: null,
  },
];

export function getMention(finalScore) {
  if (finalScore == null || Number.isNaN(Number(finalScore))) return '............';
  const s = Number(finalScore);
  if (s >= 18) return 'ممتاز';
  if (s >= 16) return 'جيد جداً';
  if (s >= 14) return 'جيد';
  if (s >= 12) return 'قريب من الجيد';
  if (s >= 10) return 'مقبول';
  return 'مؤجل / راسب';
}

export function getDepartmentName(code, departments = DEMO_DEPARTMENTS) {
  return departments.find((d) => d.code === code)?.name_ar || code || '—';
}
