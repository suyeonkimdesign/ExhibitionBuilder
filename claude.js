// POST /api/claude {prompt} -> {text}. Optional: only works when ANTHROPIC_API_KEY is set.
// GET  /api/claude            -> {enabled:true|false}
export default async function handler(req, res) {
  const key = process.env.ANTHROPIC_API_KEY;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ enabled: !!key });
  if (!key) return res.status(501).json({ error: 'Claude is not configured' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const prompt = String((req.body && req.body.prompt) || '').slice(0, 24000);
  if (!prompt) return res.status(400).json({ error: 'Missing prompt' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5', max_tokens: 2500, messages: [{ role: 'user', content: prompt }] })
    });
    const j = await r.json();
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: (j.error && j.error.message) || 'Claude error', code: r.status === 429 ? 'rate_limited' : 'error' });
    return res.status(200).json({ text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('') });
  } catch (e) { return res.status(502).json({ error: 'Could not reach Claude' }) }
}
