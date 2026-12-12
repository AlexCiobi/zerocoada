// engine/: calculul celui mai rapid loc (contract, secțiunea 4).
// shortcut: varianta falsă, timpi ficși și linie dreaptă; o înlocuiește Dijkstra pe paths.json după 12:00.
import type { Cerere, Stare, Optiune, LngLat, Coord, PlaceType } from '../shared/types'

const LABEL: Partial<Record<PlaceType, string>> = { wc: 'Toaletă', water: 'Apă gratuită', topup: 'Încărcare brățară', medical: 'Punct medical' }

export function walkMin(from: LngLat, to: LngLat): number {
  const dx = (to.lng - from.lng) * 111320 * Math.cos((from.lat * Math.PI) / 180)
  const dy = (to.lat - from.lat) * 111320
  return Math.round(((Math.hypot(dx, dy) * 1.3) / 75) * 10) / 10 // linie dreaptă × 1,3, 75 m/min
}

export function route(from: LngLat, to: LngLat): Coord[] {
  return [[from.lng, from.lat], [to.lng, to.lat]]
}

export function fastest(cerere: Cerere, stare: Stare): Optiune[] {
  const type: PlaceType[] = cerere.place_type ? [cerere.place_type] : cerere.place_id ? [] : ['bar', 'food']
  const places = stare.places.filter(p => p.open && (cerere.place_id ? p.id === cerere.place_id : type.includes(p.type)))
  return places.slice(0, 3).map((p, i) => {
    const walk = walkMin(cerere.position, p)
    const queue = 2 + i * 3 // valori fixe
    const prep = cerere.place_type ? 0 : 1
    return {
      place_id: p.id, name: p.name, label: cerere.products?.join(' + ') ?? LABEL[p.type] ?? p.name, menu_item_ids: [],
      walk_min: walk, queue_min: queue, prep_min: prep, total_min: Math.round(walk + queue + prep),
      price_lei: cerere.place_type ? null : 12, route: route(cerere.position, p),
    }
  }).sort((a, b) => a.total_min - b.total_min)
}
