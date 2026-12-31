export default function handler(req, res) {
  const configured = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  res.status(200).json({
    ok: true,
    service: 'fsh_unvi-api',
    runtime: 'nodejs',
    supabaseAdminConfigured: configured,
    timestamp: new Date().toISOString(),
  });
}
