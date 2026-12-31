# بوابة التواصل الجامعي — `fsh_unvi`

منصة تواصلية خاصة بإدارة الجامعة مبنية بـ **React (Vite)** + **Node.js (Vercel Serverless Functions)** + **Supabase** (قاعدة بيانات PostgreSQL، نظام تسجيل الدخول، وتخزين الصور والملفات)، ومهيأة للاستضافة المباشرة على **Vercel**.

## المميزات
- واجهة عربية كاملة (**RTL**) متجاوبة مع الحاسوب والهاتف.
- نظام تسجيل دخول وإنشاء حسابات عبر **Supabase Auth**.
- أدوار وصلاحيات: مدير النظام (`admin`)، موظف/أستاذ (`staff`)، طالب (`student`).
- نشر الإعلانات والمنشورات مع تصنيف (إداري، أكاديمي، عاجل، نشاط)، تثبيت، بحث وتصفية.
- رفع وعرض **الصور والملفات** (PDF, Word, Excel...) عبر **Supabase Storage**.
- تعليقات وردود تفاعلية تحت كل منشور.
- لوحة إدارة المستخدمين وتغيير الصلاحيات عبر دالة **Node.js API** آمنة (`/api/admin/users`).
- وضع تجريبي تلقائي عند عدم وجود مفاتيح Supabase بعد لمعاينة الواجهة مباشرة.

## إعداد Supabase (خطوة واحدة)
1. أنشئ مشروعاً جديداً على [Supabase](https://supabase.com).
2. افتح **SQL Editor → New Query**، انسخ محتوى الملف `supabase/schema.sql` وشغّله.
   - سيُنشئ الجداول: `profiles`, `posts`, `attachments`, `comments`.
   - سيُفعّل **RLS** وسيُنشئ Trigger لتسجيل المستخدمين الجدد تلقائياً.
   - سيُنشئ حاويتي التخزين: `avatars` و `post-attachments`.
3. انسخ المفاتيح من **Project Settings → API**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (سري — للخادم فقط)

## التشغيل محلياً
```bash
npm install
cp .env.example .env
# أضف مفاتيح Supabase في ملف .env
npm run dev
```

## النشر على Vercel
أضف متغيرات البيئة الأربعة في **Project Settings → Environment Variables** داخل Vercel:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

لتعيين أول حساب كمدير (`admin`)، شغّل في Supabase SQL Editor:
```sql
update public.profiles set role = 'admin' where email = 'your-email@university.edu';
```
