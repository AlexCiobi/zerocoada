// Decorul 3D: fiecare loc e construit din bucăți simple (fill-extrusion cu bază și înălțime).
// Coordonate locale în metri; fața fiecărui loc e spre -x (o rotim spre cea mai apropiată alee).
import type { Feature, Polygon, Point } from 'geojson'
import type { Place } from '../../shared/types'

export const COL = { canopy: '#34344A', surface2: '#1F1F2B', line: '#2A2A3A', steel: '#3A3A4C', accent: '#D4FF3A', hot: '#FF3D8B', text: '#F5F3EE', closed: '#3A3A48', tree: '#16241B', tree2: '#1B2B21', bg: '#0A0A0F' }
type Part = { x: number; y: number; w: number; d: number; base: number; h: number; c: string | 'q'; round?: boolean }
const b = (x: number, y: number, w: number, d: number, base: number, h: number, c: Part['c']): Part => ({ x, y, w, d, base, h, c })
const o = (x: number, y: number, r: number, base: number, h: number, c: Part['c']): Part => ({ x, y, w: r * 2, d: r * 2, base, h, c, round: true })
// copertină plată și subțire (treptele arătau „low poly”)
const roof = (x: number, y: number, w: number, d: number, base: number, rise: number, c: Part['c'], _along: 'x' | 'y' = 'y') =>
  [b(x, y, w, d, base + rise * 0.5, base + rise * 0.5 + 0.35, c)]

const MAIN_STAGE: Part[] = [
  b(0, 0, 28, 60, 0, 2.4, COL.surface2),                                   // podeaua
  b(13, 0, 3, 60, 0, 22, COL.surface2),                                    // peretele din spate
  b(1, 0, 28, 64, 20, 21.2, COL.steel), b(3, 0, 20, 56, 21.2, 23, COL.steel), // acoperișul
  ...[-13, 13].flatMap(x => [-31, 31].map(y => b(x, y, 1.6, 1.6, 0, 20, COL.steel))), // turnurile de schelă
  b(-5, 37, 1.2, 12, 6, 17, COL.accent), b(-5, -37, 1.2, 12, 6, 17, COL.accent), // ecranele mari
  b(-13, 25, 1.8, 2.4, 9, 18, COL.bg), b(-13, -25, 1.8, 2.4, 9, 18, COL.bg),   // boxele suspendate
  b(26, 18, 10, 9, 0, 3, COL.surface2), b(26, -18, 10, 9, 0, 3, COL.surface2), b(26, 0, 8, 6, 0, 3, COL.surface2), // backstage
  b(-17, 0, 0.6, 54, 0, 1.2, COL.steel),                                    // gardul din față
  b(-13.5, 0, 0.8, 62, 19.2, 20, COL.accent),                               // schela de lumini din față
  b(-58, 0, 7, 9, 0, 4, COL.surface2), b(-58, 0, 8, 10, 4, 4.5, COL.steel),  // turnul de sunet
]
const SMALL_STAGE: Part[] = [
  b(0, 0, 16, 30, 0, 1.6, COL.surface2),
  ...roof(1, 0, 20, 34, 8, 3, COL.steel, 'x'),                              // cort
  ...[-9, 9].flatMap(x => [-16, 16].map(y => b(x, y, 0.8, 0.8, 0, 8, COL.steel))),
  b(7, 0, 1, 14, 2, 7.5, COL.accent),                                      // un singur ecran
  b(15, 0, 6, 10, 0, 3, COL.surface2),
  b(-12, 0, 0.5, 26, 0, 1.1, COL.steel),
]

function parts(p: Place): Part[] {
  switch (p.type) {
    case 'stage': return p.id === 'stage-main' ? MAIN_STAGE : SMALL_STAGE
    case 'bar': return [
      b(3.5, 0, 6, 18, 0, 2.8, COL.surface2),                               // containerul
      b(-1.2, 0, 2, 18, 0, 1.15, 'q'),                                      // tejgheaua
      ...roof(0.5, 0, 13, 22, 3.4, 1.2, COL.canopy, 'x'),                   // cortul, neutru
      b(-5.9, 0, 0.6, 22, 3.9, 4.6, 'q'),                                    // banda din față: culoarea cozii
      ...[-5.8, 6.8].flatMap(x => [-10.6, 10.6].map(y => b(x, y, 0.35, 0.35, 0, 3.4, COL.steel))),
      o(-7, -6, 0.6, 0, 1.1, COL.steel), o(-7.5, 0, 0.6, 0, 1.1, COL.steel), o(-7, 6, 0.6, 0, 1.1, COL.steel), // mese înalte
    ]
    case 'food': return [
      b(1.2, 0, 5, 11, 0.5, 3.2, COL.surface2), b(1.2, 0, 5.2, 11.2, 3.2, 3.5, COL.canopy), // food truck
      b(1.2, 6.9, 4.4, 2.6, 0.5, 2.6, COL.surface2),                        // cabina
      b(-2.2, 0, 1.6, 10, 2.5, 2.75, 'q'), b(-1.15, 0, 0.5, 10, 0.5, 1.3, 'q'), // copertina și tejgheaua: culoarea cozii
      b(-7, -3, 1.8, 4, 0, 0.75, COL.steel), b(-7, 3, 1.8, 4, 0, 0.75, COL.steel), // mese
    ]
    case 'wc': return [
      ...[0, 1, 2, 3, 4, 5].flatMap(i => [b(0, -6.5 + i * 2.6, 2.2, 2.2, 0, 2.4, COL.surface2), b(-1.15, -6.5 + i * 2.6, 0.2, 1.4, 0.2, 2.1, 'q'), b(0, -6.5 + i * 2.6, 2.4, 2.4, 2.4, 2.6, COL.canopy)]),
      b(-3.2, 0, 0.8, 3, 0, 0.9, COL.steel),                                // chiuvete
    ]
    case 'water': return [o(0, 0, 2.2, 0, 0.9, 'q'), o(0, 0, 0.9, 0.9, 1.3, COL.surface2), o(0, 0, 0.25, 1.3, 2.4, COL.steel)]
    case 'topup': return [b(0, 0, 4, 5, 0, 2.6, 'q'), b(0, 0, 6, 7, 2.6, 2.9, COL.surface2), b(-2.1, 0, 0.2, 2.4, 1, 2, COL.accent)]
    case 'gate': return [
      b(0, 9.5, 2, 2, 0, 7.5, COL.surface2), b(0, -9.5, 2, 2, 0, 7.5, COL.surface2),
      b(0, 0, 1.4, 21, 5.8, 7.5, 'q'),                                      // banner
      ...[-5, -1.7, 1.7, 5].map(y => b(-0.4, y, 0.4, 1.6, 0, 1.1, COL.steel)), // turnicheți
    ]
    case 'medical': return [
      b(0, 0, 12, 12, 0, 3.4, COL.text), ...roof(0, 0, 13, 13, 3.4, 1.4, COL.text, 'x'),
      b(0, 0, 4.4, 1.4, 4.8, 4.9, COL.hot), b(0, 0, 1.4, 4.4, 4.8, 4.9, COL.hot),
      b(-10, 0, 3, 6, 0, 2.4, COL.text),                                    // ambulanța
    ]
    case 'station': return [
      b(0, 5, 40, 12, 0, 7, COL.surface2), ...roof(0, 5, 42, 14, 7, 2.4, COL.steel, 'y'),
      b(0, -6, 58, 4, 0, 0.9, COL.steel), b(0, -6, 40, 4.4, 4, 4.3, COL.steel),
      ...[-18, -6, 6, 18].map(x => b(x, -6, 0.4, 0.4, 0.9, 4, COL.steel)),
    ]
  }
}

// shortcut: decorul e mărit față de realitate ca să se vadă de pe telefon
const S = 1.6, H = 1.35
export const metersToLngLat = (lat: number) => ({ kx: 1 / (111320 * Math.cos((lat * Math.PI) / 180)), ky: 1 / 111320 })

function ring(p: Place, q: Part, angle: number): number[][] {
  const { kx, ky } = metersToLngLat(p.lat), [c, s] = [Math.cos(angle), Math.sin(angle)]
  const at = (x: number, y: number) => { const [X, Y] = [x * c - y * s, x * s + y * c]; return [p.lng + X * S * kx, p.lat + Y * S * ky] }
  if (q.round) return Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return at(q.x + Math.cos(a) * q.w / 2, q.y + Math.sin(a) * q.d / 2) })
  // colțuri rotunjite: volumele arată finisate, nu cutii
  const r = Math.min(q.w, q.d) < 0.8 ? 0 : Math.min(1.2, Math.min(q.w, q.d) * 0.2)
  const [x0, x1, y0, y1] = [q.x - q.w / 2 + r, q.x + q.w / 2 - r, q.y - q.d / 2 + r, q.y + q.d / 2 - r]
  if (!r) return [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]
  const pts: number[][] = []
  for (const [cx, cy, a0] of [[x1, y0, -Math.PI / 2], [x1, y1, 0], [x0, y1, Math.PI / 2], [x0, y0, Math.PI]] as const)
    for (let i = 0; i <= 4; i++) { const a = a0 + (i / 4) * (Math.PI / 2); pts.push(at(cx + Math.cos(a) * r, cy + Math.sin(a) * r)) }
  return [...pts, pts[0]]
}

// fața spre cea mai apropiată alee; scenele mereu spre vest (spre porți)
export function facing(p: Place, pathPts: number[][]): number {
  if (p.type === 'stage') return 0
  let best = pathPts[0], bd = Infinity
  for (const q of pathPts) { const d = (q[0] - p.lng) ** 2 + (q[1] - p.lat) ** 2; if (d < bd && d > 1e-12) { bd = d; best = q } }
  if (!best) return 0
  const { kx, ky } = metersToLngLat(p.lat)
  return Math.atan2(-(best[1] - p.lat) / ky, -(best[0] - p.lng) / kx)
}

export function sceneFeatures(places: Place[], queueColor: (p: Place) => string, angles: Map<string, number>): Feature<Polygon>[] {
  return places.flatMap(p => parts(p).map(q => ({
    type: 'Feature' as const,
    properties: { id: p.id, base: q.base * H, h: q.h * H, color: !p.open && q.c !== COL.steel ? COL.closed : q.c === 'q' ? queueColor(p) : q.c },
    geometry: { type: 'Polygon' as const, coordinates: [ring(p, q, angles.get(p.id) ?? 0)] },
  })))
}

// zona publicului: evantai în fața scenei
export function crowdZones(places: Place[]): Feature<Polygon>[] {
  return places.filter(p => p.type === 'stage').map(p => {
    const big = p.id === 'stage-main', r = big ? 62 : 34, x0 = big ? -16 : -10
    const pts = Array.from({ length: 25 }, (_, i) => { const a = Math.PI / 2 + (i / 24) * Math.PI; return [x0 + Math.cos(a) * r, Math.sin(a) * r * (big ? 0.95 : 0.9)] })
    const { kx, ky } = metersToLngLat(p.lat)
    const ringPts = [[x0, -r * 0.95], ...pts, [x0, r * 0.95]].map(([x, y]) => [p.lng + x * S * kx, p.lat + y * S * ky])
    return { type: 'Feature' as const, properties: { id: p.id, big }, geometry: { type: 'Polygon' as const, coordinates: [[...ringPts, ringPts[0]]] } }
  })
}

type XY = [number, number]
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// cadru local în metri în jurul unui punct (x spre est, y spre nord)
const frame = (o: { lng: number; lat: number }) => {
  const { kx, ky } = metersToLngLat(o.lat)
  return { ll: (x: number, y: number) => [o.lng + x * kx, o.lat + y * ky], xy: (lng: number, lat: number): XY => [(lng - o.lng) / kx, (lat - o.lat) / ky] }
}
const inRing = (x: number, y: number, r: number[][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c } return c }
const box = (F: ReturnType<typeof frame>, x: number, y: number, w: number, d: number, a: number, base: number, h: number, color: string): Feature<Polygon> => {
  const [c, s] = [Math.cos(a), Math.sin(a)], pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]]
  return { type: 'Feature', properties: { base, h, color }, geometry: { type: 'Polygon', coordinates: [pts.map(([u, v]) => F.ll(x + u * c - v * s, y + u * s + v * c))] } }
}
const anchor = (places: Place[]) => places.find(p => p.id === 'gate-a') ?? places[0]

// conturul festivalului: învelitoarea locurilor și aleilor, umflată neregulat și rotunjită (porțile stau pe gard)
export function siteRing(places: Place[], pathPts: number[][]): number[][] {
  const F = frame(anchor(places))
  const pts = [...places.filter(p => p.type !== 'station').map(p => F.xy(p.lng, p.lat)), ...pathPts.map(q => F.xy(q[0], q[1]))].filter(([x]) => x > -12)
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: XY, a: XY, b: XY) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: XY[]) => { const h: XY[] = []; for (const p of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p) } h.pop(); return h }
  const hull = [...half(pts), ...half([...pts].reverse())]
  const cx = hull.reduce((s, p) => s + p[0], 0) / hull.length, cy = hull.reduce((s, p) => s + p[1], 0) / hull.length
  const r = rng(5), dense: XY[] = []
  hull.forEach((a, i) => { const b = hull[(i + 1) % hull.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 22); for (let k = 0; k < n; k++) dense.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]) })
  let ring: XY[] = dense.map(([x, y]) => { const d = x < 30 ? 7 : 30 + r() * 26, L = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / L * d, y + (y - cy) / L * d] })
  for (let it = 0; it < 3; it++) ring = ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]] as XY[] })
  return [...ring, ring[0]].map(([x, y]) => F.ll(x, y))
}

// gardul: pereți subțiri pe contur
export function fence(ring: number[][]): Feature<Polygon>[] {
  const F = frame({ lng: ring[0][0], lat: ring[0][1] })
  return ring.slice(1).map((q, i) => {
    const [a, b] = [F.xy(ring[i][0], ring[i][1]), F.xy(q[0], q[1])]
    return box(F, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.3, 0.5, Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 2.2, '#34344A')
  })
}

// copaci: pâlcuri în festival, departe de locuri și alei, și o centură deasă chiar după gard
export function trees(places: Place[], pathPts: number[][], ring: number[][], zones: Feature<Polygon>[], avoid: number[][] = []): Feature<Polygon>[] {
  const rnd = rng(11), F = frame(anchor(places)), R = ring.map(q => F.xy(q[0], q[1]))
  const P = [...places.map(p => F.xy(p.lng, p.lat)), ...avoid.map(q => F.xy(q[0], q[1]))], A = pathPts.map(q => F.xy(q[0], q[1])), Z = zones.map(z => z.geometry.coordinates[0].map(q => F.xy(q[0], q[1])))
  const far = (x: number, y: number, pts: XY[], m: number) => pts.every(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 > m * m)
  const xs = R.map(q => q[0]), ys = R.map(q => q[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, spots: XY[] = []
  const groves = Array.from({ length: 12 }, () => [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)])
  for (let i = 0; i < 1600 && spots.length < 170; i++) {
    const g = groves[i % groves.length], x = g[0] + (rnd() - 0.5) * 40, y = g[1] + (rnd() - 0.5) * 30
    if (inRing(x, y, R) && far(x, y, P, 34) && far(x, y, A, 10) && !Z.some(z => inRing(x, y, z))) spots.push([x, y])
  }
  R.forEach(([x, y], i) => { if (i % 2 || x < 15) return; const L = Math.hypot(x - cx, y - cy); for (let k = 0; k < 2; k++) { const d = 6 + rnd() * 30; spots.push([x + (x - cx) / L * d + (rnd() - 0.5) * 8, y + (y - cy) / L * d + (rnd() - 0.5) * 8]) } })
  return spots.flatMap(([x, y]) => {
    const r = 2 + rnd() * 2.4, h = 5 + rnd() * 4, color = rnd() > 0.5 ? COL.tree : COL.tree2
    const disc = (rr: number) => { const ring = Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2 + rnd() * 0.2; return F.ll(x + Math.cos(a) * rr, y + Math.sin(a) * rr) }); return [[...ring, ring[0]]] }
    // coroana din două trepte, ca să pară rotundă
    return [
      { type: 'Feature' as const, properties: { base: 1.4, h: h * 0.7, color }, geometry: { type: 'Polygon' as const, coordinates: disc(r) } },
      { type: 'Feature' as const, properties: { base: h * 0.7, h, color }, geometry: { type: 'Polygon' as const, coordinates: disc(r * 0.62) } },
    ]
  })
}

// reperul festivalului: roata mare, în planul est-vest ca s-o vezi din unghiul de pornire
export const WHEEL_AT: XY = [425, -24] // metri față de Poarta A
export function wheel(places: Place[]): { blocks: Feature<Polygon>[]; lights: Feature<Point>[] } {
  const F = frame(anchor(places)), [wx, wy] = WHEEL_AT, Rw = 15, cz = 18, n = 32, chord = (2 * Math.PI * Rw) / n
  const blocks: Feature<Polygon>[] = [], lights: Feature<Point>[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = wx + Math.cos(a) * Rw, z = cz + Math.sin(a) * Rw
    const w = Math.max(0.5, chord * Math.abs(Math.sin(a))), hh = Math.max(0.5, chord * Math.abs(Math.cos(a)))
    blocks.push(box(F, x, wy, w, 0.6, 0, z - hh / 2, z + hh / 2, COL.steel))
    if (i % 2 === 0) { blocks.push(box(F, x, wy, 1.7, 1.7, 0, z - 2.6, z - 0.8, COL.text)); lights.push({ type: 'Feature', properties: { color: COL.text }, geometry: { type: 'Point', coordinates: F.ll(x, wy) } }) }
  }
  blocks.push(box(F, wx, wy, 1.6, 1.6, 0, cz - 0.8, cz + 0.8, COL.steel))
  for (const dx of [-5, 5]) blocks.push(box(F, wx + dx * 0.5, wy - 2.5, 0.7, 0.7, 0, 0, cz, COL.steel), box(F, wx + dx * 0.5, wy + 2.5, 0.7, 0.7, 0, 0, cz, COL.steel))
  blocks.push(box(F, wx, wy, 12, 7, 0, 0, 0.6, COL.surface2))
  return { blocks, lights }
}

// în afara gardului: campingul la nord și parcarea lângă gară, ca festivalul să aibă scară
export function outskirts(places: Place[], ring: number[][]): Feature<Polygon>[] {
  const rnd = rng(23), F = frame(anchor(places)), R = ring.map(q => F.xy(q[0], q[1])), out: Feature<Polygon>[] = []
  const maxY = Math.max(...R.map(q => q[1])), tents = ['#2A2A3A', '#34344A', '#3B3048', '#2D3A47', '#46402F', '#2F4038']
  const [ccx, ccy, rx, ry] = [270, maxY + 85, 160, 62]
  for (let x = ccx - rx; x <= ccx + rx; x += 9) for (let y = ccy - ry; y <= ccy + ry; y += 8) {
    const jx = x + (rnd() - 0.5) * 3, jy = y + (rnd() - 0.5) * 3
    if (((jx - ccx) / rx) ** 2 + ((jy - ccy) / ry) ** 2 > 1 || inRing(jx, jy, R) || rnd() < 0.18 || Math.abs(jx - ccx) < 4) continue
    const a = (rnd() - 0.5) * 0.6, c = tents[(rnd() * tents.length) | 0]
    out.push(box(F, jx, jy, 2.8, 3.4, a, 0, 1.5, c))
  }
  const st = places.find(p => p.id === 'station'), cars = ['#2A2A3A', '#3A3A4C', '#4A4A5C', '#24242F', '#5A5868']
  if (st) { const [sx, sy] = F.xy(st.lng, st.lat)
    for (let row = 0; row < 8; row++) for (let k = 0; k < 44; k++) {
      if (rnd() < 0.3) continue
      const x = sx + 70 + k * 2.7, y = sy - 70 - row * 7.5 + (row % 2) * 1.2
      out.push(box(F, x, y, 1.9, 4.4, 0, 0, 1.3, cars[(rnd() * cars.length) | 0]))
    } }
  return out
}

// stâlpi de lumină pe marginile promenadelor (în locul bulinelor din mijlocul drumului)
export function lamps(places: Place[], mains: number[][][]): { blocks: Feature<Polygon>[]; lights: Feature<Point>[] } {
  const F = frame(anchor(places)), blocks: Feature<Polygon>[] = [], lights: Feature<Point>[] = []
  let side = 1
  for (const line of mains) {
    const pts = line.map(q => F.xy(q[0], q[1])); let acc = 12
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue
      for (acc += L; acc >= 26; acc -= 26) {
        const t = 1 - (acc - 26) / L, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L
        const [px, py] = [x + nx * 8 * side, y + ny * 8 * side]; side = -side
        blocks.push(box(F, px, py, 0.35, 0.35, 0, 0, 5.5, COL.steel))
        lights.push({ type: 'Feature', properties: { color: '#FFC83D' }, geometry: { type: 'Point', coordinates: F.ll(px, py) } })
      }
    }
  }
  return { blocks, lights }
}

// oamenii: mulțime deasă în fața scenelor, mai rară pe alei
export function people(places: Place[], pathPts: number[][]): Feature<Point>[] {
  const rnd = rng(31), out: Feature<Point>[] = []
  const dot = (lng: number, lat: number, lit: boolean): Feature<Point> => ({ type: 'Feature', properties: { lit }, geometry: { type: 'Point', coordinates: [lng, lat] } })
  for (const p of places.filter(q => q.type === 'stage')) {
    const big = p.id === 'stage-main', r = (big ? 62 : 34) * S, x0 = (big ? -16 : -10) * S, F = frame(p)
    for (let i = 0; i < (big ? 1600 : 600); i++) {
      const a = Math.PI / 2 + rnd() * Math.PI, rr = r * (0.12 + 0.86 * Math.pow(rnd(), 0.75))
      const [lng, lat] = F.ll(x0 + Math.cos(a) * rr, Math.sin(a) * rr * 0.93); out.push(dot(lng, lat, rnd() < 0.05))
    }
  }
  const F = frame(anchor(places))
  for (let i = 0; i < 500 && pathPts.length; i++) {
    const q = pathPts[(rnd() * pathPts.length) | 0], [x, y] = F.xy(q[0], q[1]); if (x < 0) continue
    const [lng, lat] = F.ll(x + (rnd() - 0.5) * 9, y + (rnd() - 0.5) * 9); out.push(dot(lng, lat, rnd() < 0.03))
  }
  return out
}

// luminile de scenă care se plimbă prin public (momentul de mișcare al hărții)
export function beams(places: Place[], t: number): Feature<Point>[] {
  const colors = [COL.accent, COL.hot, '#3DA9FF', COL.accent]
  return places.filter(p => p.type === 'stage').flatMap(p => {
    const big = p.id === 'stage-main', r = big ? 40 : 20, { kx, ky } = metersToLngLat(p.lat)
    return colors.slice(0, big ? 4 : 2).map((c, i) => {
      const a = t * (0.35 + i * 0.07) + i * 1.7
      const [x, y] = [(big ? -40 : -22) + Math.cos(a * 1.3) * r * 0.45, Math.sin(a) * r]
      return { type: 'Feature' as const, properties: { color: c, big }, geometry: { type: 'Point' as const, coordinates: [p.lng + x * S * kx, p.lat + y * S * ky] } }
    })
  })
}

// mulțimea (siluete minimaliste: corp + cap), pusă unde stă lumea în realitate:
// - la coadă, în șir în fața tejghelei (din queues); - publicul în evantaiul din fața scenelor;
// - restul pe alei, lângă celula din tabela crowd. Culoarea: gri-lavandă → roz (--hot) unde e aglomerat.
const PER_FIG = 5
type Cell = { cell_id?: string; lng: number; lat: number; people: number }
type QueueInfo = { people: number; wait_min: number }
const mix = (a: number[], b: number[], t: number) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('')
const CALM = [0xcf, 0xcb, 0xe0], HOT = [0xff, 0x3d, 0x8b]
const FRONT: Partial<Record<Place['type'], number>> = { bar: -3, food: -4, wc: -2.4, water: -3, topup: -3, gate: -1.5 }

export function crowdFigures(cells: Cell[], places: Place[], queues: Map<string, QueueInfo>, angles: Map<string, number>, pathPts: number[][]): Feature<Polygon>[] {
  const out: Feature<Polygon>[] = []
  if (!places.length) return out
  const { kx, ky } = metersToLngLat(places[0].lat)
  const hex = (lng: number, lat: number, r: number) => Array.from({ length: 9 }, (_, i) => { const a = ((i % 8) / 8) * Math.PI * 2; return [lng + Math.cos(a) * r * kx, lat + Math.sin(a) * r * ky] })
  const figure = (lng: number, lat: number, color: string, s: number) => out.push(
    { type: 'Feature', properties: { color, base: 0, h: 1.9 * s }, geometry: { type: 'Polygon', coordinates: [hex(lng, lat, 0.62 * s)] } },
    { type: 'Feature', properties: { color, base: 2.1 * s, h: 2.8 * s }, geometry: { type: 'Polygon', coordinates: [hex(lng, lat, 0.45 * s)] } })
  const meters = (lng: number, lat: number, p: { lng: number; lat: number }) => Math.hypot((p.lng - lng) / kx, (p.lat - lat) / ky)
  const inStand = (lng: number, lat: number) => places.some(p => meters(lng, lat, p) < (p.type === 'stage' ? 26 : p.type === 'station' ? 40 : 12))
  const seeded = (key: string) => { let h = 7; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) | 0; return rng((Math.abs(h) % 2147483646) + 1) } // fiecare grup își păstrează oamenii pe loc

  // 1) cozile: un om pe siluetă, în șiruri (câte un șir pe casă, maximum 4), de la tejghea spre alee
  for (const p of places) {
    const q = queues.get(p.id), front = FRONT[p.type]
    if (!q || front == null || !p.open) continue
    const n = Math.min(32, Math.round(q.people || (q.wait_min * 60 * Math.max(1, p.servers)) / Math.max(1, p.service_sec)))
    const lanes = Math.max(1, Math.min(4, p.servers, Math.ceil(n / 4))), a = angles.get(p.id) ?? 0, [c, sn] = [Math.cos(a), Math.sin(a)]
    const color = mix(CALM, HOT, (q.wait_min - 5) / 10), rnd = seeded(p.id)
    for (let i = 0; i < n; i++) {
      const lane = i % lanes, row = Math.floor(i / lanes)
      const x = front - row * 1.25 - (rnd() - 0.5) * 0.3, y = (lane - (lanes - 1) / 2) * 2.2 + (rnd() - 0.5) * 0.4
      const X = (x * c - y * sn) * S, Y = (x * sn + y * c) * S
      figure(p.lng + X * kx, p.lat + Y * ky, color, 0.9 + rnd() * 0.2)
    }
  }

  // 2) publicul scenelor: oamenii din celulele apropiate, mai deși spre scenă
  const used = new Set<Cell>()
  for (const st of places.filter(p => p.type === 'stage')) {
    const big = st.id === 'stage-main', R = (big ? 62 : 34) * S, x0 = (big ? -16 : -10) * S
    const near = cells.filter(cl => meters(cl.lng, cl.lat, st) < R * 1.1)
    near.forEach(cl => used.add(cl))
    const people = near.reduce((t, cl) => t + cl.people, 0)
    const n = Math.min(big ? 520 : 240, Math.round(people / PER_FIG))
    const color = mix(CALM, HOT, people / (big ? 1800 : 700)), rnd = seeded(st.id)
    for (let i = 0; i < n; i++) {
      const ang = Math.PI / 2 + rnd() * Math.PI, d = (0.12 + 0.88 * Math.pow(rnd(), 1.6)) * R // aproape de scenă e mai plin
      const lng = st.lng + (x0 + Math.cos(ang) * d) * kx, lat = st.lat + Math.sin(ang) * d * 0.95 * ky
      if (!inStand(lng, lat)) figure(lng, lat, color, 0.85 + rnd() * 0.3)
    }
  }

  // 3) restul: pe alei, lângă celulă (oameni care merg), mai rari
  for (const cl of cells) {
    if (used.has(cl)) continue
    const n = Math.min(14, Math.round(cl.people / (PER_FIG * 2)))
    if (!n) continue
    const pts = pathPts.filter(q => Math.hypot((q[0] - cl.lng) / kx, (q[1] - cl.lat) / ky) < 20)
    if (!pts.length) continue
    const color = mix(CALM, HOT, (cl.people - 80) / 100), rnd = seeded(cl.cell_id ?? cl.lng + ',' + cl.lat)
    for (let i = 0; i < n; i++) {
      const q = pts[Math.floor(rnd() * pts.length)], lng = q[0] + (rnd() - 0.5) * 5 * kx, lat = q[1] + (rnd() - 0.5) * 5 * ky
      if (!inStand(lng, lat)) figure(lng, lat, color, 0.85 + rnd() * 0.3)
    }
  }
  return out
}
