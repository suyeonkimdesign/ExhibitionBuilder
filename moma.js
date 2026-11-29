// GET /api/moma?kind=artist|title|object|random|exhibition&q=...&page=0&size=24
import { moma, clean, slim, rank, send } from './_moma.js';

export default async function handler(req, res) {
  try {
    const { kind = 'title', q = '', id = '', page = '0', size = '24', onview = '' } = req.query;
    const p = Math.max(0, parseInt(page) || 0), n = Math.min(60, Math.max(1, parseInt(size) || 24));
    const pageOf = list => ({ total: list.length, page: p, size: n, objects: list.slice(p * n, p * n + n) });

    if (kind === 'object') {
      const j = await moma('/objects/' + encodeURIComponent(String(id).replace(/\D/g, '')));
      if (j.error) return send(res, 404, { error: j.error });
      return send(res, 200, { object: slim(j.objects ? j.objects[0] : j) });
    }
    if (kind === 'random') {
      const j = await moma('/objects/random', { onview: onview ? 1 : '' });
      if (j.error) return send(res, 502, { error: j.error });
      return send(res, 200, { object: slim(j) }, 'no-store');
    }
    const term = clean(q);
    if (!term) return send(res, 400, { error: 'Missing search term' });

    if (kind === 'artist') {
      const j = await moma('/artists', { search: term });
      if (j.error) return send(res, 404, { error: j.error });
      const artists = (j.artists || []).map(a => ({
        id: a.artistID, name: a.displayName, bio: a.displayDate || '', nationality: a.nationality || '',
        count: a.objectCount || (a.objects || []).length,
        objects: (a.objects || []).map(slim)
      })).sort((a, b) => b.count - a.count);
      const all = artists.flatMap(a => a.objects);
      const seen = new Set(), list = all.filter(o => !seen.has(o.id) && seen.add(o.id)).sort(rank);
      return send(res, 200, { artists: artists.map(({ objects, ...a }) => a), ...pageOf(list) });
    }
    if (kind === 'exhibition') {
      const j = await moma('/exhibitions', { search: term });
      if (j.error) return send(res, 404, { error: j.error });
      const raw = j.exhibitions || j.Exhibitions || [];
      const ex = raw.slice(0, 40).map(e => ({
        id: e.exhibitionID ?? e.ExhibitionID ?? e.id ?? null,
        title: e.exhibitionTitle ?? e.ExhibitionTitle ?? e.title ?? e.Title ?? '',
        dates: [e.exhibitionBeginDate ?? e.beginDate ?? '', e.exhibitionEndDate ?? e.endDate ?? ''].filter(Boolean).join(' – ')
      })).filter(e => e.title);
      return send(res, 200, { exhibitions: ex });
    }
    // title search; MoMA rejects some punctuation, so fall back to the longest words
    let j = await moma('/objects', { searchtype: 'title', search: term });
    if (j.error) {
      const words = term.split(' ').filter(w => w.length > 2).sort((a, b) => b.length - a.length).slice(0, 2).join(' ');
      if (words && words !== term) j = await moma('/objects', { searchtype: 'title', search: words });
    }
    if (j.error) return send(res, 404, { error: j.error, objects: [], total: 0 });
    return send(res, 200, pageOf((j.objects || []).map(slim).sort(rank)));
  } catch (e) {
    return send(res, e.status || 500, { error: e.message || 'Server error' });
  }
}
