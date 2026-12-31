import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

function getServiceClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function getAnonClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function hashBirthDate(raw) {
  const cleaned = String(raw || '').replace(/\D/g, '');
  return crypto.createHash('sha256').update(cleaned).digest('hex');
}

function deriveAuthPassword(matricule, birthDateHash) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || 'fsh-univ-secret';
  return crypto
    .createHmac('sha256', secret)
    .update(`${matricule}:${birthDateHash}`)
    .digest('hex');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const serviceClient = getServiceClient();
  const anonClient = getAnonClient();
  if (!serviceClient || !anonClient) {
    return res.status(503).json({
      error: 'إعدادات Supabase غير مكتملة على الخادم.',
    });
  }

  const matricule = String(req.body?.matricule || '').replace(/\s+/g, '');
  const password = String(req.body?.password || '').trim();

  if (!matricule || !password) {
    return res.status(400).json({ error: 'يرجى إدخال رقم التسجيل وتاريخ الإزدياد.' });
  }

  try {
    const { data: student, error: lookupError } = await serviceClient
      .from('student_records')
      .select('id, matricule, nom, prenom, nom_ar, prenom_ar, birth_date_hash, date_naissance, specialty, department_code, profile_id')
      .eq('matricule', matricule)
      .single();

    if (lookupError || !student) {
      return res.status(401).json({ error: 'رقم التسجيل غير مسجّل!' });
    }

    const inputHash = hashBirthDate(password);
    const cleanedStored = String(student.date_naissance || '').replace(/\D/g, '');
    const storedHash =
      student.birth_date_hash && student.birth_date_hash.length === 64
        ? student.birth_date_hash
        : hashBirthDate(cleanedStored || student.birth_date_hash);

    if (inputHash !== storedHash) {
      return res.status(401).json({ error: 'كلمة المرور (تاريخ الإزدياد) غير صحيحة!' });
    }

    const syntheticEmail = `${student.matricule}@student.fsh.univ`;
    const authPassword = deriveAuthPassword(student.matricule, storedHash);
    const fullName =
      [student.nom_ar, student.prenom_ar].filter(Boolean).join(' ').trim() ||
      [student.nom, student.prenom].filter(Boolean).join(' ').trim() ||
      `طالب ${student.matricule}`;

    let userId = student.profile_id;

    if (!userId) {
      const { data: created, error: createError } = await serviceClient.auth.admin.createUser({
        email: syntheticEmail,
        password: authPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          department: student.department_code || 'HIS',
          matricule: student.matricule,
        },
      });

      if (createError) {
        const { data: signInAttempt } = await anonClient.auth.signInWithPassword({
          email: syntheticEmail,
          password: authPassword,
        });
        userId = signInAttempt?.user?.id || null;
        if (!userId) {
          return res.status(500).json({ error: createError.message || 'تعذر تهيئة حساب الطالب.' });
        }
      } else {
        userId = created.user.id;
      }

      await serviceClient
        .from('student_records')
        .update({ profile_id: userId })
        .eq('id', student.id);
    }

    await serviceClient.from('profiles').upsert(
      {
        id: userId,
        email: syntheticEmail,
        full_name: fullName,
        role: 'student',
        department: student.department_code || 'العلوم الإنسانية',
        department_code: student.department_code || null,
        specialty: student.specialty || null,
        matricule: student.matricule,
        date_naissance: student.date_naissance || null,
      },
      { onConflict: 'id' }
    );

    const { data: sessionData, error: sessionError } = await anonClient.auth.signInWithPassword({
      email: syntheticEmail,
      password: authPassword,
    });

    if (sessionError || !sessionData?.session) {
      return res.status(500).json({ error: 'تعذر إنشاء جلسة الدخول للطالب.' });
    }

    return res.status(200).json({
      session: {
        access_token: sessionData.session.access_token,
        refresh_token: sessionData.session.refresh_token,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'خطأ غير متوقع في الخادم.' });
  }
}
