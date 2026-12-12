import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import './style.css'
import { createClient } from '@supabase/supabase-js'
import type { Place, Queue, MenuItem, PlaceType, CrowdCell } from '../../shared/types'
import type { Feature, FeatureCollection, LineString } from 'geojson'
import { send, onMessage } from './bridge'
import type { placeModels } from './models'
import { crowdFigures, sceneFeatures, crowdZones, fence, trees, beams, facing, siteRing, outskirts, lamps, people, WHEEL_AT, metersToLngLat } from './scene'
// shortcut: aleile vin din fișierul static (ca la engine/), nu din Supabase; de confirmat cu Alexandru
import paths from '../../shared/data/paths.json'
// shortcut: doar ca „Du-mă aici” să meargă când harta e deschisă singură (fără aplicație); în aplicație traseul vine prin showRoute
import { route as walkRoute } from '../../engine'
import type { Coord } from '../../shared/types'

maplibregl.setWorkerUrl(workerUrl)

const mode = new URLSearchParams(location.search).get('mode') === 'admin' ? 'admin' : 'user'
const url = import.meta.env.VITE_SUPABASE_URL
// fără map/.env harta pornește goală, nu se blochează
const db = url ? createClient(url, import.meta.env.VITE_SUPABASE_ANON_KEY) : null
if (!db) console.warn('Lipsește map/.env: VITE_SUPABASE_URL și VITE_SUPABASE_ANON_KEY')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

// DESIGN.md: pragurile cozii (verde < 5, galben 5-12, roșu > 12)
const C = { ok: '#3DFFA2', mid: '#FFC83D', bad: '#FF4D4D', accent: '#D4FF3A', muted: '#9A98A8' }
const waitColor = (w?: number) => (w == null ? C.muted : w < 5 ? C.ok : w <= 12 ? C.mid : C.bad)
const NEUTRAL: PlaceType[] = ['stage', 'station', 'medical']
const KEY: PlaceType[] = ['stage', 'station', 'medical']
const KIND: Record<PlaceType, string> = { bar: 'Bar', food: 'Mâncare', wc: 'Toaletă', water: 'Apă gratuită', topup: 'Încărcare brățară', gate: 'Poartă', medical: 'Punct medical', stage: 'Scenă', station: 'Gară' }

// iconițe minimaliste (traseu 24px, linie 2.4) pe bulina etichetei
const ICON: Record<PlaceType, string> = {
  bar: 'M5 4h14l-7 8zM12 12v8M8 20h8',
  food: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.2 1.2-3 4-3 7v4h3',
  wc: '',
  water: 'M12 3.5c3 4 6 7 6 10.5a6 6 0 0 1-12 0c0-3.5 3-6.5 6-10.5z',
  topup: 'M13 2 5 13h6l-1 9 8-11h-6z',
  gate: 'M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5',
  medical: 'M12 5v14M5 12h14',
  stage: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  station: 'M5 15V7a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM5 11h14M9 21l1.5-3M15 21l-1.5-3',
}
const glyph = (t: PlaceType) => t === 'wc' ? '<b>WC</b>' : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[t]}"/></svg>`

const pathFC = paths as FeatureCollection<LineString>
const pathPts = pathFC.features.filter(f => !f.properties?.spur).flatMap(f => f.geometry.coordinates)
let places: Place[] = []
const angles = new Map<string, number>()
const queues = new Map<string, Queue>()
let menu: MenuItem[] = []
const tags = new Map<string, HTMLElement>()
let openId: string | null = null
let me: maplibregl.Marker | null = null
let filter: PlaceType[] | null = null // setFilter; reperele (scene, gară, medical) rămân mereu
const visible = (p: Place) => !filter || KEY.includes(p.type) || filter.includes(p.type)
const crowd = new Map<string, CrowdCell>()

const map = new maplibregl.Map({
  container: 'map',
  style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  center: [28.6199, 43.9576], zoom: 15, pitch: 0, bearing: 0,
  maxPitch: 72, attributionControl: { compact: true },
  pixelRatio: Math.min(devicePixelRatio, 1.5), // shortcut: 1.5 în loc de 2 = cu ~45% mai puțini pixeli de desenat (etichetele sunt HTML, rămân clare); urcă la 2 dacă telefoanele țin 60 fps
})
if (import.meta.env.DEV) Object.assign(window, { __map: map }) // pentru capturi de test
// Atribuirea compactă pornește desfăcută și acoperă etichete: o strângem la „i” (rămâne la un tap).
map.once('idle', () => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))

const fc = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features })
const qColor = (p: Place) => waitColor(queues.get(p.id)?.wait_min ?? 0)
const src = (id: string) => map.getSource(id) as maplibregl.GeoJSONSource | undefined

let models: ReturnType<typeof placeModels> | null = null
function paint() {
  const shown = places.filter(visible)
  src('blocks')?.setData(fc(sceneFeatures(shown, qColor, angles)))
  models?.update(shown, angles, qColor)
  src('dots')?.setData(fc(shown.filter(p => p.open && !NEUTRAL.includes(p.type)).map(p => ({ type: 'Feature', properties: { color: qColor(p) }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } }))))
  for (const p of places) {
    const el = tags.get(p.id); if (!el) continue
    const w = queues.get(p.id)?.wait_min
    el.classList.toggle('closed', !p.open)
    el.parentElement!.style.display = visible(p) ? '' : 'none'
    const dot = el.querySelector<HTMLElement>('.dot'), min = el.querySelector<HTMLElement>('.min')
    if (dot && !NEUTRAL.includes(p.type)) dot.style.background = p.open ? waitColor(w ?? 0) : C.muted
    if (min) min.textContent = !p.open ? 'închis' : String(Math.round(w ?? 0))
    // de departe, pe telefon: locurile fără coadă rămân doar bulina verde (mai puțin zgomot)
    el.classList.toggle('ok', mode === 'user' && p.open && (w ?? 0) < 5)
  }
  if (openId) renderSheet(openId)
  drawCrowd() // cozile se văd și ca șiruri de oameni
}

function addTags() {
  for (const p of places) {
    const el = document.createElement('button')
    el.type = 'button'
    el.setAttribute('aria-label', p.name)
    const neutral = NEUTRAL.includes(p.type)
    el.className = 'tag' + (p.type === 'stage' ? ' big' : '')
    el.append(Object.assign(document.createElement('span'), { className: 'dot' + (neutral ? ' key' : ''), innerHTML: glyph(p.type) }))
    el.append(Object.assign(document.createElement('span'), { className: 'nm', textContent: p.name }))
    if (!neutral) el.append(Object.assign(document.createElement('span'), { className: 'min' }), Object.assign(document.createElement('span'), { className: 'unit', textContent: 'min' }))
    el.addEventListener('click', e => { e.stopPropagation(); select(p.id) })
    tags.set(p.id, el)
    // MapLibre mută elementul markerului prin transform: stilul și animațiile stau pe copil, altfel eticheta rămâne în urma hărții
    const pin = Object.assign(document.createElement('div'), { className: 'pin' }); pin.append(el)
    new maplibregl.Marker({ element: pin, anchor: 'bottom', subpixelPositioning: true }).setLngLat([p.lng, p.lat]).addTo(map)
  }
  // de departe: doar bulina și minutele; de aproape și numele; foarte de departe ascundem standurile
  const zoomDim = () => {
    const z = map.getZoom()
    for (const p of places) {
      const el = tags.get(p.id); if (!el || KEY.includes(p.type)) continue
      el.classList.toggle('compact', z < 17.4)
      el.classList.toggle('dim', mode === 'user' && z < 15.7) // panoul vrea minutele peste tot
    }
  }
  map.on('zoom', zoomDim); zoomDim()
}

const ease = (t: number) => 1 - Math.pow(2, -10 * t)

function select(id: string) {
  const p = places.find(q => q.id === id); if (!p) return
  send({ type: 'placeClicked', payload: { place_id: id } })
  tags.get(openId ?? '')?.classList.remove('on'); tags.get(id)?.classList.add('on')
  if (openId !== id) { menuOpen = false; sheet.scrollTop = 0 }
  openId = id
  renderSheet(id)
  const desktop = innerWidth >= 900
  map.easeTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), p.type === 'stage' ? 17 : 17.8), pitch: 62, duration: calm ? 0 : 1200, easing: ease,
    padding: desktop ? { left: 460, top: 0, right: 0, bottom: 0 } : { bottom: sheet.offsetHeight, top: 0, left: 0, right: 0 } })
}

function closeSheet() {
  if (!openId) return
  tags.get(openId)?.classList.remove('on'); openId = null
  sheet.hidden = true
  map.easeTo({ padding: { left: 0, right: 0, top: 0, bottom: 0 }, duration: calm ? 0 : 700 })
}

const sheet = document.getElementById('sheet') as HTMLElement
// ciupitul pe touchpad / Ctrl+rotiță în afara hărții ar mări toată pagina (fișa iese din ecran); harta își face zoom-ul ei
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault() }, { passive: false })
addEventListener('gesturestart', e => e.preventDefault())
// pe telefon tragi fișa în jos ca s-o închizi, ca la sheet-urile iOS (mânerul de sus promite asta)
let drag: { y: number } | null = null
sheet.addEventListener('pointerdown', e => {
  const t = e.target as HTMLElement
  if (innerWidth >= 900 || !t.closest('.grab, .head') || t.closest('button')) return
  drag = { y: e.clientY }; sheet.setPointerCapture(e.pointerId); sheet.style.transition = 'none'
})
sheet.addEventListener('pointermove', e => { if (drag) sheet.style.transform = `translate(-50%, ${Math.max(0, e.clientY - drag.y)}px)` })
const endDrag = (e: PointerEvent) => {
  if (!drag) return
  const dy = e.clientY - drag.y; drag = null
  sheet.style.transition = ''; sheet.style.transform = ''
  if (dy > 80) closeSheet()
}
sheet.addEventListener('pointerup', endDrag); sheet.addEventListener('pointercancel', endDrag)
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

let menuOpen = false

function renderSheet(id: string) {
  const p = places.find(q => q.id === id); if (!p) return
  const q = queues.get(id), hasQueue = !NEUTRAL.includes(p.type)
  const sells = p.type === 'bar' || p.type === 'food'
  const items = menu.filter(m => m.place_id === id).sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || a.price_lei - b.price_lei)
  const w = q?.wait_min ?? 0, w15 = q?.wait_min_15 ?? w
  const trend = q?.trend === 'up' ? 'crește' : q?.trend === 'down' ? 'scade' : 'stabilă'
  const meta = [KIND[p.type], p.open ? '' : 'închis', p.covered ? 'acoperit' : ''].filter(Boolean).join(' · ')
  const scroll = sheet.scrollTop
  sheet.innerHTML = `
    <div class="grab" aria-hidden="true"></div>
    <div class="head">
      <div><h2 class="name" id="sheet-name">${esc(p.name)}</h2><p class="meta">${meta}</p></div>
      <button class="x" type="button" aria-label="Închide fișa"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 1l12 12M13 1L1 13"/></svg></button>
    </div>
    ${hasQueue && p.open ? `<div class="now">
      <p class="big" aria-label="Coada acum: ${Math.round(w)} minute"><span class="dot" style="background:${waitColor(w)}"></span>${Math.round(w)}<small>MIN</small></p>
      <p class="later">Peste 15 min<br><b>${Math.round(w15)} min</b>, ${trend}</p>
    </div>` : ''}
    ${sells ? `<details class="menu"${menuOpen ? ' open' : ''}>
      <summary>Meniu<span>${items.length ? items.length + ' produse' : ''}</span><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg></summary>
      ${items.length ? `<ul>${items.map(m => `<li class="${m.in_stock ? '' : 'out'}"><span class="pname">${esc(m.name)}</span><span class="price">${m.in_stock ? m.price_lei + ' <span class="unit">lei</span>' : 's-a terminat'}</span></li>`).join('')}</ul>` : '<p class="empty">Meniul se încarcă.</p>'}
    </details>` : ''}
    ${mode === 'user' && p.open ? `<div class="actions">
      <button class="btn primary" data-a="go" type="button">Du-mă aici</button>
      ${sells ? '<button class="btn" data-a="order" type="button">Comandă</button>' : ''}
      <button class="btn icon" data-a="report" type="button" aria-label="Raportează coada" title="Raportează coada"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg></button>
    </div>` : ''}`
  sheet.scrollTop = scroll
  sheet.hidden = false
  sheet.querySelector('details')?.addEventListener('toggle', e => { menuOpen = (e.target as HTMLDetailsElement).open })
  sheet.querySelector('.x')?.addEventListener('click', closeSheet)
  sheet.querySelectorAll<HTMLButtonElement>('[data-a]').forEach(b => b.addEventListener('click', () => {
    send({ type: 'placeAction', payload: { place_id: id, action: b.dataset.a as 'go' | 'order' | 'report' } })
    const p = places.find(q => q.id === id)
    if (b.dataset.a === 'go' && me && p && !embedded()) showRoute(walkRoute(me.getLngLat(), p), p.id)
  }))
}

async function load() {
  if (db) {
    const [pl, qu, mi] = await Promise.all([db.from('places').select('*'), db.from('queues').select('*'), db.from('menu_items').select('*')])
    for (const r of [pl, qu, mi]) if (r.error) console.error(r.error.message)
    places = (pl.data ?? []) as Place[]; menu = (mi.data ?? []) as MenuItem[]
    for (const q of (qu.data ?? []) as Queue[]) queues.set(q.place_id, q)
    const ch = db.channel('map')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queues' }, e => { const q = e.new as Queue; if (q?.place_id) { queues.set(q.place_id, q); paint() } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, e => { const m = e.new as MenuItem; if (m?.id) { menu = [...menu.filter(x => x.id !== m.id), m]; paint() } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'places' }, e => { const p = e.new as Place; if (p?.id) { places = places.map(x => x.id === p.id ? p : x); paint() } })
    {
      const cr = await db.from('crowd').select('*')
      for (const c of (cr.data ?? []) as CrowdCell[]) crowd.set(c.cell_id, c)
      ch.on('postgres_changes', { event: '*', schema: 'public', table: 'crowd' }, e => { const c = e.new as CrowdCell; if (c?.cell_id) { crowd.set(c.cell_id, c); drawCrowd() } })
    }
    ch.subscribe()
  } else {
    // shortcut: fără chei Supabase (local sau pe Vercel), citim locurile din fișier și inventăm cozi ca să se vadă designul; dispare când pui cheile
    const g = JSON.parse((await import('../../shared/data/places.geojson?raw')).default)
    places = g.features.map((f: any) => ({ ...f.properties, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], open: true }))
    menu = (await import('../../shared/data/menu.json')).default as MenuItem[]
    const fake = () => { for (const p of places) if (!NEUTRAL.includes(p.type)) { const w = Math.max(0, (queues.get(p.id)?.wait_min ?? Math.random() * 18) + (Math.random() - 0.5) * 4); queues.set(p.id, { place_id: p.id, people: 0, wait_min: w, wait_min_15: w + 2, trend: 'up', updated_at: '' }) } paint() }
    fake(); setInterval(fake, 3000)
  }
  for (const p of places) angles.set(p.id, facing(p, pathPts))
}

map.on('load', async () => {
  // harta noastră, nu o hartă de oraș: fără numele de străzi și localități de sub festival
  for (const l of map.getStyle().layers) {
    if (l.type === 'symbol') map.setLayoutProperty(l.id, 'visibility', 'none')
    // drumurile reale de sub festival seamănă cu aleile noastre: le stingem
    else if (l.type === 'line') map.setPaintProperty(l.id, 'line-opacity', 0.25)
  }
  map.setSky({ 'sky-color': '#0A0A0F', 'horizon-color': '#15151E', 'fog-color': '#0A0A0F', 'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75 })
  map.setLight({ anchor: 'map', position: [1.3, 210, 35], intensity: 0.45, color: '#F5F3EE' })
  await load()
  // three.js vine într-un fișier separat: harta pornește fără să-l aștepte la descărcare
  if (places.length) models = await import('./models').then(m => m.placeModels(map, places.find(p => p.id === 'gate-a') ?? places[0]), e => { console.warn('modele 3D', e); return null })
  const site = places.filter(p => p.type !== 'station')
  const zones = crowdZones(places)
  // lățime în metri la orice zoom: m1 pe promenade, m2 pe aleile mici
  const metres = (m1: number, m2: number) => ['interpolate', ['exponential', 2], ['zoom'], 14, ['case', ['get', 'main'], m1 / 8, m2 / 8], 22, ['case', ['get', 'main'], m1 * 32, m2 * 32]] as any

  if (site.length) {
    const ring = siteRing(places, pathPts)
    const gate = places.find(p => p.id === 'gate-a') ?? site[0], k = metersToLngLat(gate.lat)
    const wheelLL = [gate.lng + WHEEL_AT[0] * k.kx, gate.lat + WHEEL_AT[1] * k.ky]
    const l = lamps(places, pathFC.features.filter(f => f.properties?.main).map(f => f.geometry.coordinates))
    map.addSource('ground', { type: 'geojson', data: fc([{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }]) })
    map.addLayer({ id: 'ground', type: 'fill', source: 'ground', paint: { 'fill-color': '#16161D' } })
    map.addLayer({ id: 'ground-edge', type: 'line', source: 'ground', paint: { 'line-color': '#2A2A3A', 'line-width': 1 } })
    map.addSource('decor', { type: 'geojson', data: fc(fence(ring)) })
    map.addSource('lamps', { type: 'geojson', data: fc(l.lights) })
    models?.setSpots([...trees(places, pathPts, ring, zones, [wheelLL]), ...outskirts(places, ring), ...l.spots, { lng: wheelLL[0], lat: wheelLL[1], kind: 'wheel' }], ['pine', 'car', 'tent', 'lamp', 'wheel'])
    map.addSource('people', { type: 'geojson', data: fc(people(places, pathPts)) })
  }
  map.addSource('crowd-zones', { type: 'geojson', data: fc(zones) })
  map.addLayer({ id: 'crowd-zones', type: 'fill', source: 'crowd-zones', paint: { 'fill-color': '#1B1B24' } })
  map.addLayer({ id: 'crowd-edge', type: 'line', source: 'crowd-zones', paint: { 'line-color': '#262632', 'line-width': 1 } })

  map.addSource('paths', { type: 'geojson', data: pathFC })
  map.addLayer({ id: 'paths-edge', type: 'line', source: 'paths', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#30303E', 'line-width': metres(12, 6) } })
  map.addLayer({ id: 'paths', type: 'line', source: 'paths', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#24242F', 'line-width': metres(11, 5) } })
  map.addSource('route', { type: 'geojson', data: fc([]) })
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const
  map.addLayer({ id: 'route-halo', type: 'line', source: 'route', layout: round, paint: { 'line-color': '#3DA9FF', 'line-width': 12, 'line-opacity': 0.25 } })
  map.addLayer({ id: 'route', type: 'line', source: 'route', layout: round, paint: { 'line-color': '#3DA9FF', 'line-width': 5 } })
  if (map.getSource('people')) map.addLayer({ id: 'people', type: 'circle', source: 'people', paint: {
    'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 15, 0.5, 18, 1.5, 20, 4],
    'circle-color': ['case', ['get', 'lit'], '#F5F3EE', '#8E8CA3'], 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 15, ['case', ['get', 'lit'], 0.4, 0.18], 17.5, ['case', ['get', 'lit'], 0.9, 0.6]] } })
  if (map.getSource('lamps')) map.addLayer({ id: 'lamps', type: 'circle', source: 'lamps', paint: {
    'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 15, 2, 18, 9, 20, 30], 'circle-color': ['get', 'color'], 'circle-blur': 1, 'circle-opacity': 0.4 } })

  // luminile de scenă peste public
  map.addSource('beams', { type: 'geojson', data: fc(beams(places, 0)) })
  map.addLayer({ id: 'beams', type: 'circle', source: 'beams', paint: { 'circle-color': ['get', 'color'], 'circle-blur': 1, 'circle-opacity': 0.22,
    'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 15, ['case', ['get', 'big'], 14, 8], 18, ['case', ['get', 'big'], 110, 60]] } })

  if (mode === 'admin') {
    map.addSource('crowd', { type: 'geojson', data: fc([]) })
    map.addLayer({ id: 'crowd', type: 'heatmap', source: 'crowd', paint: {
      'heatmap-weight': ['interpolate', ['linear'], ['get', 'people'], 0, 0, 150, 1],
      'heatmap-radius': ['interpolate', ['exponential', 2], ['zoom'], 15, 18, 18, 120],
      'heatmap-opacity': 0.7,
      'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.25, 'rgba(61,255,162,0.5)', 0.55, C.mid, 0.85, C.bad] } })
    drawCrowd()
  }
  // mulțimea live în 3D, sub standuri; în modul user înlocuiește puncticele statice cât timp vin date
  map.addSource('blocks', { type: 'geojson', data: fc([]) })
  map.addSource('dots', { type: 'geojson', data: fc([]) })
  map.addLayer({ id: 'glow', type: 'circle', source: 'dots', paint: { 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 15, 9, 17, 18, 19, 60], 'circle-blur': 1, 'circle-opacity': 0.35, 'circle-color': ['get', 'color'] } })
  const extrude = { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.92, 'fill-extrusion-vertical-gradient': true } as any
  if (map.getSource('decor')) map.addLayer({ id: 'decor', type: 'fill-extrusion', source: 'decor', paint: extrude })
  map.addLayer({ id: 'blocks', type: 'fill-extrusion', source: 'blocks', paint: extrude })
  // modelele 3D înlocuiesc cutiile; „blocks” rămâne invizibil doar pentru tap pe clădire (și ca rezervă dacă un model nu se încarcă)
  if (models) {
    map.addLayer(models.layer)
    models.ready.then(() => { if (models!.allPlaces()) map.setPaintProperty('blocks', 'fill-extrusion-opacity', 0) })
  }
  drawCrowd()
  addTags(); paint()

  map.on('click', 'blocks', e => { const id = e.features?.[0]?.properties?.id; if (id) select(id) })
  map.on('click', e => { if (!map.queryRenderedFeatures(e.point, { layers: ['blocks'] }).length) closeSheet() })
  map.on('mouseenter', 'blocks', () => (map.getCanvas().style.cursor = 'pointer'))
  map.on('mouseleave', 'blocks', () => (map.getCanvas().style.cursor = ''))
  addEventListener('keydown', e => e.key === 'Escape' && closeSheet())

  // momentul de intrare: harta se ridică în 3D și încadrează festivalul
  if (site.length) {
    const bounds = new maplibregl.LngLatBounds([site[0].lng, site[0].lat], [site[0].lng, site[0].lat]); site.forEach(p => bounds.extend([p.lng, p.lat]))
    // pe telefon (vertical) rotim ca latura lungă a festivalului să stea pe înălțimea ecranului
    const tall = innerWidth < innerHeight
    const cam = map.cameraForBounds(bounds, { pitch: 55, bearing: tall ? -75 : -20, padding: tall ? { top: 90, bottom: 30, left: 10, right: 10 } : { top: 80, bottom: 40, left: 40, right: 40 } })
    // pe telefon intrăm puțin mai aproape: oricum tragi cu degetul
    if (cam) map.easeTo({ ...cam, zoom: (cam.zoom ?? 16) + (tall ? 0.7 : 0), pitch: 55, bearing: tall ? -75 : -20, duration: calm ? 0 : 2200, easing: ease })
  }

  // pe telefon ciupești și rotești cu degetele: butoanele de zoom doar cu mouse
  if (matchMedia('(pointer: fine)').matches) map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')

  send({ type: 'ready', payload: undefined })
  const gate = places.find(p => p.id === 'gate-a')
  if (mode === 'user' && gate) {
    // omul: punct albastru pe care îl tragi cu mouse-ul sau cu degetul
    const el = Object.assign(document.createElement('div'), { className: 'me', title: 'Trage ca să te muți' })
    me = new maplibregl.Marker({ element: el, draggable: true }).setLngLat([gate.lng + 0.0002, gate.lat]).addTo(map)
    const report = () => { const { lng, lat } = me!.getLngLat(); send({ type: 'positionChanged', payload: { lng, lat } }); updateNav() }
    let last = 0
    me.on('drag', () => { const t = performance.now(); if (t - last > 150) { last = t; report() } })
    me.on('dragstart', () => el.classList.add('held'))
    me.on('dragend', () => { el.classList.remove('held'); report() })
    report()
  }
})

// aglomerația (siluete 3D peste tot, hartă termică în panou): simulatorul scrie ~100 de celule odată, deci desenăm cel mult o dată pe secundă
let crowdTimer = 0
function drawCrowd() {
  if (crowdTimer) return
  crowdTimer = setTimeout(() => {
    crowdTimer = 0
    const cells = [...crowd.values()]
    models?.setSpots(crowdFigures(cells, places, queues, angles, pathPts), ['person'])
    if (cells.length && map.getLayer('people')) map.setLayoutProperty('people', 'visibility', 'none')
    src('crowd')?.setData(fc(cells.map(c => ({ type: 'Feature', properties: { people: c.people }, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } }))))
  }, 1000)
}

const embedded = () => window.parent !== window || !!(window as { ReactNativeWebView?: unknown }).ReactNativeWebView
// În aplicație, banda de traseu a aplicației stă sus peste hartă: coborâm butoanele de zoom sub ea.
document.body.classList.toggle('embedded', embedded())
// navigarea: traseul se scurtează cât mergi, iar sus apare timpul rămas
let nav: { coords: Coord[]; name: string } | null = null
const navEl = Object.assign(document.createElement('div'), { className: 'nav', hidden: true })
navEl.setAttribute('role', 'status'); document.body.append(navEl)
const navText = document.createElement('span'), navEnd = Object.assign(document.createElement('button'), { type: 'button', className: 'end', textContent: 'Gata' })
navEnd.addEventListener('click', () => clearRoute()); navEl.append(navText, navEnd)
const metersBetween = (a: Coord, b: Coord) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180), (b[1] - a[1]) * 111320)
const drawRoute = (coords: Coord[]) => src('route')?.setData(fc([{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }]))
function updateNav() {
  if (!nav || !me) return
  const { lng, lat } = me.getLngLat(), here: Coord = [lng, lat]
  let near = 0
  nav.coords.forEach((c, i) => { if (metersBetween(here, c) < metersBetween(here, nav!.coords[near])) near = i })
  const rest: Coord[] = [here, ...nav.coords.slice(near + 1)]
  drawRoute(rest)
  let m = 0; for (let i = 1; i < rest.length; i++) m += metersBetween(rest[i - 1], rest[i])
  navText.innerHTML = m < 15 ? `Ai ajuns la <b>${esc(nav.name)}</b>` : `<b>${Math.max(1, Math.round(m / 75))} min</b> până la ${esc(nav.name)}`
}

function showRoute(coords: Coord[], placeId?: string) {
  if (coords.length < 2) return
  closeSheet() // ca în Apple Maps: fișa face loc traseului
  drawRoute(coords)
  // în aplicație banda e a lui Radu (INTERFATA.md): harta doar scurtează traseul
  if (mode === 'user') { if (placeId) tags.get(placeId)?.classList.add('on'); nav = { coords, name: places.find(p => p.id === placeId)?.name ?? 'destinație' }; navEl.hidden = embedded(); updateNav() }
  const b = new maplibregl.LngLatBounds(coords[0], coords[0]); coords.forEach(c => b.extend(c))
  const desktop = innerWidth >= 900, pad = 60
  map.fitBounds(b, { padding: desktop && openId ? { left: 460 + pad, top: pad, right: pad, bottom: pad } : { left: pad, right: pad, top: 90, bottom: (openId ? sheet.offsetHeight : 0) + pad },
    pitch: map.getPitch(), bearing: map.getBearing(), maxZoom: 18, duration: calm ? 0 : 1000, easing: ease })
}
const clearRoute = () => { src('route')?.setData(fc([])); nav = null; navEl.hidden = true; tags.forEach((el, id) => id !== openId && el.classList.remove('on')) }

onMessage(msg => {
  if (msg.type === 'setPosition') { me?.setLngLat([msg.payload.lng, msg.payload.lat]); updateNav() }
  else if (msg.type === 'showRoute') showRoute(msg.payload.route, msg.payload.place_id)
  else if (msg.type === 'clearRoute') clearRoute()
  else if (msg.type === 'focusPlace') select(msg.payload.place_id)
  else if (msg.type === 'setFilter') { filter = msg.payload.types.length ? msg.payload.types : null; paint() }
  else console.log('[-> map]', msg)
})
