// Shared helpers for the MoMA proxy. The token never leaves the server.
const BASE = 'https://api.moma.org/api';

export const clean = s => String(s || '').normalize('NFKC').replace(/[^\p{L}\p{N}\s'’-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);

export async function moma(path, params = {}) {
  const token = process.env.MOMA_TOKEN;
  if (!token) throw Object.assign(new Error('MOMA_TOKEN is not set'), { status: 500 });
  const u = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) if (v != null && v !== '') u.searchParams.set(k, v);
  u.searchParams.set('token', token);
  const r = await fetch(u, { headers: { accept: 'application/json' } });
  const text = await r.text();
  let j; try { j = JSON.parse(text) } catch { j = { message: text.slice(0, 200) } }
  if (!r.ok || (j && j.message && !j.objects && !j.artists && !j.exhibitions)) return { error: j.message || ('HTTP ' + r.status) };
  return j;
}

// "51 1/4 x 38 1/4" (130.1 x 97.1 cm)" -> {h:130.1, w:97.1}
export function cm(dim) {
  const m = String(dim || '').match(/\(\s*([\d.]+)\s*[x×]\s*([\d.]+)(?:\s*[x×]\s*[\d.]+)?\s*cm\s*\)/i);
  return m ? { h: +m[1], w: +m[2] } : { h: null, w: null };
}

export function slim(o) {
  const d = cm(o.dimensions);
  return {
    id: o.objectID, number: o.objectNumber, title: o.title || 'Untitled',
    artist: o.displayName || '', artistID: o.artistID || null, bio: o.displayDate || '',
    year: o.dated || (o.dateBegin ? String(o.dateBegin) : ''), dateBegin: o.dateBegin || null,
    medium: o.medium || '', dimensions: o.dimensions || '', h_cm: d.h, w_cm: d.w,
    classification: o.classification || '', department: o.department || '',
    onView: !!o.onView, credit: o.creditLine || '',
    thumb: o.thumbnail || '', image: o.fullImage || ''
  };
}

const RANK = { Painting: 0, Sculpture: 1, Photograph: 2, Drawing: 3, Installation: 3, 'Media and Performance': 3, Print: 5 };
export function rank(a, b) {
  return (!!b.image - !!a.image) || (b.onView - a.onView) ||
    ((RANK[a.classification] ?? 4) - (RANK[b.classification] ?? 4)) || ((a.dateBegin || 9999) - (b.dateBegin || 9999));
}

export function send(res, status, body, cache = 's-maxage=86400, stale-while-revalidate=604800') {
  res.setHeader('Cache-Control', status === 200 ? cache : 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(status).send(JSON.stringify(body));
}
