import { createClient } from '@supabase/supabase-js';

const ALLOWED_ROLES = new Set(['admin', 'staff', 'student']);

function getAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function verifyAdminRequest(req, supabaseAdmin) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return { error: 'مطلوب رمز مصادقة (Bearer token)', status: 401 };
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return { error: 'جلسة غير صالحة أو منتهية', status: 401 };
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('id, role')
    .eq('id', userData.user.id)
    .single();

  if (profileError || !profile || profile.role !== 'admin') {
    return { error: 'هذه العملية مخصصة لمدير النظام فقط', status: 403 };
  }

  return { user: userData.user, profile };
}

export default async function handler(req, res) {
  const supabaseAdmin = getAdminClient();
  if (!supabaseAdmin) {
    return res.status(503).json({
      error: 'متغيرات SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY غير مضبوطة على الخادم.',
    });
  }

  const authCheck = await verifyAdminRequest(req, supabaseAdmin);
  if (authCheck.error) {
    return res.status(authCheck.status).json({ error: authCheck.error });
  }

  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, role, department, avatar_url, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({ users: data || [] });
  }

  if (req.method === 'PATCH') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const { userId, role } = body;

    if (!userId || !ALLOWED_ROLES.has(role)) {
      return res.status(400).json({ error: 'بيانات غير صالحة (userId أو role)' });
    }

    if (userId === authCheck.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'لا يمكنك إزالة صلاحية المدير عن حسابك الحالي' });
    }

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({ role })
      .eq('id', userId)
      .select('id, email, full_name, role, department, avatar_url, created_at')
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({ user: data });
  }

  res.setHeader('Allow', 'GET, PATCH');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
