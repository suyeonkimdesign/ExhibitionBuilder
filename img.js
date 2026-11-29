// GET /api/img?u=<MoMA image URL>  — streams MoMA images from this site's own origin,
// so three.js can use them as WebGL textures (needs same-origin or CORS).
const HOSTS = new Set(['moma-images.museum.moma.org', 'api.moma.org']);

export default async function handler(req, res) {
  let u;
  try { u = new URL(String(req.query.u || '')) } catch { return res.status(400).send('Bad url') }
  if (u.protocol !== 'https:' || !HOSTS.has(u.hostname) || !/\.(jpe?g|png|gif|webp)$/i.test(u.pathname)) return res.status(400).send('Not a MoMA image');
  const r = await fetch(u, { headers: { accept: 'image/*' } });
  if (!r.ok) return res.status(r.status).send('Image not found');
  const buf = Buffer.from(await r.arrayBuffer());
  res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=2592000, immutable');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(200).send(buf);
}
