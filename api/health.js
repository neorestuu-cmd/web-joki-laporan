const { getPoolStatus } = require('./ai/_gemini-key-manager.js');

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const poolStatus = getPoolStatus();
  const supabaseReady = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  res.status(200).json({
    status: 'ok',
    serverTime: new Date().toISOString(),
    aiReady: poolStatus.serviceAvailable,
    aiKeysTotal: poolStatus.totalKeys,
    aiKeysAvailable: poolStatus.availableKeys,
    supabaseReady,
    environment: 'vercel-serverless'
  });
};
