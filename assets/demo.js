// Data and algorithms kept separate from the DOM, so the examples are testable.
export const weights = { ilçe: 0.2, mahalle: 0.1, eşya: 0.15, marka: 0.14, model: 0.06, renk: 0.05 };
export function matchScore(sameCity, equalFields, similarity) {
  if (!sameCity) return null;
  const terms = Object.entries(weights).reduce(
    (sum, [key, w]) => sum + (equalFields.includes(key) ? w : 0),
    0,
  );
  return Math.round((terms + similarity * 0.3) * 1000) / 1000;
}
export const variants = [
  { id: '1', source_id: '201', code: 'K-01', barcode: '111', producer_code: '6030', name: 'Mavi kalem' },
  { id: '2', source_id: '202', code: 'K-02', barcode: '222', producer_code: '6030', name: 'Siyah kalem' },
];
// Mirrors the identifier resolution in fzd-xml/scripts/xml_core.py for the sample rows.
export function resolve(rows, rule) {
  let keys = ['barcode', 'code', 'source_id'].filter((k) => rule[k]);
  if (!keys.length) keys = ['producer_code'];
  const groups = keys.map((k) => rows.filter((r) => r[k] === rule[k])).filter((items) => items.length);
  if (!groups.length) return 'not_found';
  const hits = groups.reduce((a, b) => a.filter((r) => b.includes(r)));
  if (!hits.length) return 'conflicting_identifiers';
  if (hits.length > 1) return 'ambiguous_match';
  return hits[0];
}
export const points = [
  ['Anıtkabir', 64, 102],
  ['Kızılay', 183, 155],
  ['Kuğulu Park', 245, 222],
  ['Ankara Kalesi', 258, 55],
  ['Hamamönü', 337, 95],
];
export function route(ids) {
  const stops = ids.map((i) => points[i]);
  return { names: stops.map((p) => p[0]), path: stops.map(([, x, y]) => x + ',' + y).join(' ') };
}
