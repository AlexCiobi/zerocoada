// Singurul loc din api/ care știe de unde vine calculul.
// ACUM: varianta falsă de mai jos (linie dreaptă + coada din `queues`).
// CÂND Andrei urcă engine/index.ts: ștergi tot de sub linia „varianta falsă” și lași doar:
//   export { fastest, route, walkMin } from '../../engine'
import type { Cerere, Stare, Optiune, LngLat, Coord, Place, MenuItem } from '../../shared/types'

// ---------- varianta falsă ----------
const M_PER_MIN = 75

function meters(a: LngLat, b: LngLat) {
  const R = 6371000, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
export const walkMin = (a: LngLat, b: LngLat) => Math.round(((meters(a, b) * 1.3) / M_PER_MIN) * 10) / 10
export const route = (a: LngLat, b: LngLat): Coord[] => [[a.lng, a.lat], [b.lng, b.lat]]

const LABEL: Record<string, string> = { wc: 'Toaletă', water: 'Apă gratuită', topup: 'Încărcare brățară', medical: 'Punct medical', gate: 'Poartă', station: 'Gară', stage: 'Scenă' }

/** Ce produse ia omul de la acest loc, sau null dacă locul nu se potrivește. */
function pick(c: Cerere, p: Place, menu: MenuItem[]): MenuItem[] | null {
  const items = menu.filter((m) => m.place_id === p.id && m.in_stock)
  if (c.products?.length) {
    const chosen = c.products.map((prod) => items.filter((m) => m.product === prod && (!c.vegan || m.vegan)).sort((a, b) => a.price_lei - b.price_lei)[0])
    return chosen.every(Boolean) ? (chosen as MenuItem[]) : null
  }
  if (c.category) {
    const ok = items.filter((m) => m.category === c.category && (!c.vegan || m.vegan) && (c.max_price == null || m.price_lei <= c.max_price))
    const cheapest = ok.sort((a, b) => a.price_lei - b.price_lei)[0]
    return cheapest ? [cheapest] : null
  }
  if (c.place_type) return p.type === c.place_type ? [] : null
  if (c.place_id) return p.id === c.place_id ? [] : null
  return null
}

export function fastest(c: Cerere, s: Stare): Optiune[] {
  if (!s.places.length) return FIXED
  const out: Optiune[] = []
  for (const p of s.places) {
    if (!p.open) continue
    const items = pick(c, p, s.menu_items)
    if (!items) continue
    const price = items.length ? items.reduce((t, m) => t + m.price_lei, 0) : null
    if (c.products?.length && c.max_price != null && price != null && price > c.max_price) continue
    const w = walkMin(c.position, p)
    const q = s.queues.find((x) => x.place_id === p.id)
    const queue = Math.round((q?.wait_min ?? 0) * 10) / 10
    const prep = Math.round((Math.max(0, ...items.map((m) => m.prep_sec)) / 60) * 10) / 10
    out.push({
      place_id: p.id, name: p.name,
      label: items.length ? items.map((m) => m.name).join(' + ') : (LABEL[p.type] ?? p.name),
      menu_item_ids: items.map((m) => m.id),
      walk_min: w, queue_min: queue, prep_min: prep,
      total_min: Math.round((w + queue + prep) * 10) / 10,
      price_lei: price, route: route(c.position, p),
      ...(q?.source === 'camera' && q.people_lo != null && q.people_hi != null ? { camera: { lo: q.people_lo, hi: q.people_hi } } : {}),
    })
  }
  out.sort((a, b) => a.total_min - b.total_min)
  return c.place_id ? out.slice(0, 1) : out.slice(0, 3)
}

// Când baza e goală (înainte de seed), ca aplicația lui Radu să aibă ce afișa.
const FIXED: Optiune[] = [
  { place_id: 'bar-3', name: 'Bar 3', label: 'Cola', menu_item_ids: [], walk_min: 3, queue_min: 2, prep_min: 1, total_min: 6, price_lei: 12, route: [[28.6412, 43.9486], [28.6422, 43.9492]] },
  { place_id: 'bar-1', name: 'Bar 1', label: 'Cola', menu_item_ids: [], walk_min: 2, queue_min: 7, prep_min: 1, total_min: 10, price_lei: 12, route: [[28.6412, 43.9486], [28.6405, 43.9490]] },
  { place_id: 'bar-5', name: 'Bar 5', label: 'Cola', menu_item_ids: [], walk_min: 6, queue_min: 4, prep_min: 1, total_min: 11, price_lei: 11, route: [[28.6412, 43.9486], [28.6440, 43.9478]] },
]
