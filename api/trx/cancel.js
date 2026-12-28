// Vercel Serverless Proxy: POST /api/trx/cancel -> pg.dpwoffc.my.id /api/apikey/trx/cancel
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const baseUrl = (process.env.PG_BASE_URL || 'https://pg.dpwoffc.my.id').replace(/\/+$/, '');
  const apiKey = process.env.PG_API_KEY;
  if (!apiKey) return res.status(503).json({ ok: false, error: 'PG_API_KEY belum diatur di Vercel Environment Variables.' });

  const authMode = (process.env.PG_AUTH_MODE || 'header').toLowerCase();
  const authHeader = process.env.PG_AUTH_HEADER || 'x-api-key';
  const authBodyKey = process.env.PG_AUTH_BODY_KEY || 'apikey';
  const idtrxField = process.env.PG_IDTRX_FIELD || 'idtrx';

  const { idtrx, order_id, reason } = req.body || {};
  if (!idtrx && !order_id) return res.status(400).json({ ok: false, error: 'idtrx atau order_id wajib dikirim.' });

  const headers = { 'Content-Type': 'application/json' };
  const payload = {};
  if (idtrx) payload[idtrxField] = String(idtrx);
  if (order_id) payload.order_id = String(order_id);
  if (reason) payload.reason = String(reason).slice(0, 120);

  if (authMode === 'bearer') headers['Authorization'] = `Bearer ${apiKey}`;
  else if (authMode === 'body') payload[authBodyKey] = apiKey;
  else headers[authHeader] = apiKey;

  try {
    const upstream = await fetch(`${baseUrl}/api/apikey/trx/cancel`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(502).json({ ok: false, error: 'Gagal membatalkan transaksi.' });
  }
}
