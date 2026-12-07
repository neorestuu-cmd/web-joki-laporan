module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const hasKey = Boolean(process.env.GEMINI_API_KEY);
  const supabaseReady = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  res.status(200).json({
    status: 'ok',
    serverTime: new Date().toISOString(),
    aiReady: hasKey,
    supabaseReady,
    environment: 'vercel-serverless'
  });
};
