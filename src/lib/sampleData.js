export const CATEGORIES = ['الكل', 'إداري', 'أكاديمي', 'عاجل', 'نشاط'];

export const POST_CATEGORIES = ['إداري', 'أكاديمي', 'عاجل', 'نشاط'];

export const DEPARTMENTS = [
  'العلوم الإنسانية',
  'التاريخ',
  'الفلسفة',
  'علوم الإعلام والاتصال',
  'علم المكتبات والتوثيق',
  'إدارة الكلية',
];

export const ROLE_LABELS = {
  admin: 'مدير النظام',
  staff: 'موظف / أستاذ',
  student: 'طالب',
};

export const DEMO_USERS = [
  {
    id: 'demo-admin',
    email: 'admin@fsh-university.dz',
    full_name: 'إدارة كلية العلوم الإنسانية',
    role: 'admin',
    department: 'إدارة الكلية',
    avatar_url: null,
    created_at: '2026-10-01T08:00:00Z',
  },
  {
    id: 'demo-staff',
    email: 'staff@fsh-university.dz',
    full_name: 'أ. عبد الكريم ب.',
    role: 'staff',
    department: 'علوم الإعلام والاتصال',
    avatar_url: null,
    created_at: '2026-10-05T10:00:00Z',
  },
  {
    id: 'demo-student',
    email: 'student@fsh-university.dz',
    full_name: 'سارة بن علي',
    role: 'student',
    department: 'التاريخ',
    avatar_url: null,
    created_at: '2026-10-12T12:00:00Z',
  },
];

export const DEMO_POSTS = [
  {
    id: 'demo-post-1',
    author_id: 'demo-admin',
    title: 'انطلاق عملية التسجيلات الإدارية وإعادة الإدماج للموسم الجامعي',
    content:
      'تنهي إدارة كلية العلوم الإنسانية إلى علم كافة الطلبة أن ملفات إعادة الإدماج والتحويلات الداخلية تُودَع عبر هذه المنصة أو مباشرة لدى مصلحة البيداغوجيا قبل نهاية الأسبوع القادم، مرفقة بنسخة PDF واضحة من كشف النقاط.',
    category: 'عاجل',
    is_pinned: true,
    created_at: '2026-12-30T09:15:00Z',
    profiles: DEMO_USERS[0],
    attachments: [
      {
        id: 'att-1',
        file_name: 'استمارة_إعادة_الإدماج_2026.pdf',
        file_type: 'application/pdf',
        file_size: 245760,
        file_url: '#',
      },
    ],
    comments: [
      {
        id: 'c-1',
        author_id: 'demo-student',
        content: 'شكراً للإدارة على التوضيح، هل يمكن رفع الملف بصيغة صورة JPG أيضاً؟',
        created_at: '2026-12-30T10:40:00Z',
        profiles: DEMO_USERS[2],
      },
      {
        id: 'c-2',
        author_id: 'demo-staff',
        content: 'نعم، يُفضل PDF ولكن الصور الواضحة مقبولة أيضاً.',
        created_at: '2026-12-30T11:05:00Z',
        profiles: DEMO_USERS[1],
      },
    ],
  },
  {
    id: 'demo-post-2',
    author_id: 'demo-staff',
    title: 'تحديث روزنامة الامتحانات السداسية لطلبة الليسانس والماستر',
    content:
      'يرجى من جميع طلبة أقسام التاريخ والفلسفة وعلوم الإعلام والاتصال الاطلاع على التوقيت النهائي للقاعات وتوزيع الأفواج. في حال وجود أي تضارب في المواعيد يرجى ترك تعليق أو التواصل مع رئيس القسم.',
    category: 'أكاديمي',
    is_pinned: false,
    created_at: '2026-12-28T14:30:00Z',
    profiles: DEMO_USERS[1],
    attachments: [],
    comments: [],
  },
  {
    id: 'demo-post-3',
    author_id: 'demo-admin',
    title: 'دعوة لحضور الندوة العلمية حول الرقمنة في الإدارة الجامعية',
    content:
      'يسر عمادة الكلية دعوتكم لحضور الندوة العلمية يوم الثلاثاء القادم بقاعة المحاضرات الكبرى على الساعة 10:00 صباحاً، بمشاركة أساتذة ومختصين في أنظمة المعلومات الجامعية.',
    category: 'نشاط',
    is_pinned: false,
    created_at: '2026-12-26T08:00:00Z',
    profiles: DEMO_USERS[0],
    attachments: [],
    comments: [],
  },
];

export function formatRelativeDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'الآن';
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `منذ ${diffDays} يوم`;
  return date.toLocaleDateString('ar-DZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
