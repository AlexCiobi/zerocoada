// STUB pentru engine/ (Andrei), cu aceeași semnătură ca în contract (secțiunea 4).
// Când urcă Andrei, în world.ts schimbi importul pe '../../engine' și ștergi fișierul ăsta.
// Diferență: aici drumul e linie dreaptă × 1,3, fără alei.
import type { Cerere, LngLat, Optiune, Stare } from '../../shared/types'

const M_PER_MIN = 75

export function distM(a: LngLat, b: LngLat): number {
  const R = 6371000, toR = Math.PI / 180
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR
  const x = dLng * Math.cos(((a.lat + b.lat) / 2) * toR)
  return Math.sqrt(x * x + dLat * dLat) * R
}
export const walkMin = (a: LngLat, b: LngLat) => (distM(a, b) * 1.3) / M_PER_MIN
export const route = (a: LngLat, b: LngLat): [number, number][] => [[a.lng, a.lat], [b.lng, b.lat]]

export function fastest(c: Cerere, s: Stare): Optiune[] {
  const now = new Date(c.now).getTime()
  const qBy = new Map(s.queues.map(q => [q.place_id, q]))
  const out: Optiune[] = []
  for (const p of s.places) {
    if (!p.open) continue
    if (c.place_id && p.id !== c.place_id) continue
    if (c.place_type && p.type !== c.place_type) continue
    let items: typeof s.menu_items = []
    if (c.products || c.category) {
      const menu = s.menu_items.filter(m => m.place_id === p.id && m.in_stock)
      if (c.products) {
        items = c.products.map(pr => menu.find(m => m.product === pr)).filter(Boolean) as typeof items
        if (items.length !== c.products.length) continue
      } else {
        const ok = menu.filter(m => m.category === c.category && (!c.vegan || m.vegan) && (c.max_price == null || m.price_lei <= c.max_price))
        if (!ok.length) continue
        items = [ok.reduce((a, b) => (b.price_lei < a.price_lei ? b : a))]
      }
    }
    const w = walkMin(c.position, p)
    const arrive = now + w * 60_000
    const q = qBy.get(p.id)
    const perMin = (p.servers * 60) / Math.max(1, p.service_sec)
    const res = s.reservations.filter(r => r.place_id === p.id && +new Date(r.eta) >= now && +new Date(r.eta) <= arrive).length
    const people = Math.max(0, (q?.people ?? 0) - perMin * w) + res
    let queue_min = (people * p.service_sec) / Math.max(1, p.servers) / 60
    if (q?.trend === 'up') queue_min += Math.max(0, q.wait_min_15 - q.wait_min) * Math.min(1, w / 15)
    const prep_min = items.length ? Math.max(...items.map(i => i.prep_sec)) / 60 : 0
    const price = items.length ? items.reduce((a, i) => a + i.price_lei, 0) : null
    out.push({
      place_id: p.id, name: p.name, label: items.map(i => i.name).join(' + ') || p.name,
      menu_item_ids: items.map(i => i.id), walk_min: w, queue_min, prep_min,
      total_min: w + queue_min + prep_min, price_lei: price, route: route(c.position, p),
    })
  }
  return out.sort((a, b) => a.total_min - b.total_min).slice(0, c.place_id ? 1 : 3)
}
