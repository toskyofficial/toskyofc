// Vercel Serverless Proxy: POST /api/trx/create -> pg.dpwoffc.my.id /api/apikey/trx/create
// Transaction endpoint ONLY (Transfer & Withdraw intentionally excluded).
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const baseUrl = (process.env.PG_BASE_URL || 'https://pg.dpwoffc.my.id').replace(/\/+$/, '');
  const apiKey = process.env.PG_API_KEY;
  if (!apiKey) return res.status(503).json({ ok: false, error: 'PG_API_KEY belum diatur di Vercel Environment Variables.' });

  const authMode = (process.env.PG_AUTH_MODE || 'header').toLowerCase();
  const authHeader = process.env.PG_AUTH_HEADER || 'x-api-key';
  const authBodyKey = process.env.PG_AUTH_BODY_KEY || 'apikey';
  const amountField = process.env.PG_AMOUNT_FIELD || 'amount';
  const orderIdField = process.env.PG_ORDER_ID_FIELD || 'order_id';

  const { amount, order_id, note } = req.body || {};
  const numericAmount = Math.round(Number(amount) || 0);
  if (numericAmount < 100) return res.status(400).json({ ok: false, error: 'Nominal minimal Rp 100.' });

  const headers = { 'Content-Type': 'application/json' };
  const payload = { [amountField]: numericAmount, [orderIdField]: String(order_id || `TSK-${Date.now()}`) };
  if (note) payload.note = String(note).slice(0, 120);

  if (authMode === 'bearer') headers['Authorization'] = `Bearer ${apiKey}`;
  else if (authMode === 'body') payload[authBodyKey] = apiKey;
  else headers[authHeader] = apiKey;

  try {
    const upstream = await fetch(`${baseUrl}/api/apikey/trx/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    const data = await upstream.json().catch(() => ({}));
    if (data && data.transaction && typeof data.transaction.qris_url === 'string' && data.transaction.qris_url.startsWith('/')) {
      data.transaction.qris_url = `${baseUrl}${data.transaction.qris_url}`;
    }
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(502).json({ ok: false, error: 'Gagal menghubungi payment gateway.' });
  }
}
