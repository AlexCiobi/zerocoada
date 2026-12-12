import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import './style.css'
import { createClient } from '@supabase/supabase-js'
import type { Place, Queue, MenuItem, PlaceType, CrowdCell } from '../../shared/types'
import type { Feature, FeatureCollection, LineString } from 'geojson'
import { send, onMessage } from './bridge'
import type { placeModels } from './models'
import { THEME } from './theme'
import { createFriends } from './friends'
import { crowdFigures, sceneFeatures, crowdZones, fence, trees, facing, siteRing, outskirts, lamps, people, WHEEL_AT, metersToLngLat } from './scene'
// shortcut: aleile vin din fișierul static (ca la engine/), nu din Supabase; de confirmat cu Alexandru
import paths from '../../shared/data/paths.json'
// shortcut: doar ca „Du-mă aici” să meargă când harta e deschisă singură (fără aplicație); în aplicație traseul vine prin showRoute
import { route as walkRoute } from '../../engine'
import type { Coord } from '../../shared/types'

maplibregl.setWorkerUrl(workerUrl)

const qs = new URLSearchParams(location.search)
const mode = qs.get('mode') === 'admin' ? 'admin' : 'user'
// marginile aplicației peste hartă (panoul de sus, bara de taburi): nimic din hartă nu intră sub ele
const inset = (k: string) => Math.min(400, Math.max(0, Number(qs.get(k)) || 0))
const INSET = { top: inset('inset_top'), bottom: inset('inset_bottom') }
const root = document.documentElement.style
root.setProperty('--it', INSET.top + 'px'); root.setProperty('--ib', INSET.bottom + 'px')
// CSS-ul ia culorile tot din THEME
for (const [k, v] of Object.entries(THEME)) if (typeof v === 'string') root.setProperty('--' + k, v)
const url = import.meta.env.VITE_SUPABASE_URL
// fără map/.env harta pornește goală, nu se blochează
const db = url ? createClient(url, import.meta.env.VITE_SUPABASE_ANON_KEY) : null
if (!db) console.warn('Lipsește map/.env: VITE_SUPABASE_URL și VITE_SUPABASE_ANON_KEY')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
// ora festivalului (contract §1) din sim_state; fără bază: 22:00 + cât stă pagina deschisă
let simTime = Date.parse('2027-07-10T22:00:00+03:00') - performance.now()
let simLive = false
const clock = () => simLive ? simTime : simTime + performance.now()

// DESIGN.md: pragurile cozii (verde < 5, galben 5-12, roșu > 12)
const C = { ok: THEME.ok, mid: THEME.mid, bad: THEME.bad, accent: THEME.accent, muted: THEME.muted }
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
const pathLines = pathFC.features.map(f => f.geometry.coordinates)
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
  // în aplicație festivalul se vede mereu din unghi, niciodată de sus
  maxPitch: 72, minPitch: mode === 'user' ? 45 : 0, attributionControl: false,
  pixelRatio: Math.min(devicePixelRatio, 1.5), // shortcut: 1.5 în loc de 2 = cu ~45% mai puțini pixeli de desenat (etichetele sunt HTML, rămân clare); urcă la 2 dacă telefoanele țin 60 fps
})
if (import.meta.env.DEV) Object.assign(window, { __map: map }) // pentru capturi de test
// Atribuirea compactă pornește desfăcută și acoperă etichete: o strângem la „i” (rămâne la un tap).
// atribuirea în stânga jos: în dreapta jos o acoperă butonul de chat al aplicației
map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left')
map.once('idle', () => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))

const fc = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features })
const qColor = (p: Place) => waitColor(queues.get(p.id)?.wait_min ?? 0)
const src = (id: string) => map.getSource(id) as maplibregl.GeoJSONSource | undefined

let models: ReturnType<typeof placeModels> | null = null
function paint() {
  const shown = places.filter(visible)
  src('blocks')?.setData(fc(sceneFeatures(shown, qColor, angles)))
  models?.update(shown, angles, qColor)
  for (const p of places) {
    const el = tags.get(p.id); if (!el) continue
    const w = queues.get(p.id)?.wait_min
    el.classList.toggle('closed', !p.open)
    el.parentElement!.style.display = visible(p) ? '' : 'none'
    const dot = el.querySelector<HTMLElement>('.dot'), min = el.querySelector<HTMLElement>('.min')
    if (dot && !NEUTRAL.includes(p.type)) dot.style.background = p.open ? waitColor(w ?? 0) : C.muted
    if (min) min.textContent = !p.open ? 'închis' : String(Math.round(w ?? 0))
    // locurile fără coadă rămân doar bulina verde (mai puțin zgomot, și în panou)
    el.classList.toggle('ok', p.open && (w ?? 0) < 5)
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
    el.dataset.type = p.type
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
      el.classList.toggle('dim', z < 15.7)
    }
  }
  map.on('zoom', zoomDim); zoomDim()
}

const ease = (t: number) => 1 - Math.pow(2, -10 * t)

function select(id: string) {
  if (friends?.pickPlace(id)) return
  const p = places.find(q => q.id === id); if (!p) return
  dropExtra()
  send({ type: 'placeClicked', payload: { place_id: id } })
  tags.get(openId ?? '')?.classList.remove('on'); tags.get(id)?.classList.add('on')
  if (openId !== id) send({ type: 'placeOpened', payload: { place_id: id } }) // aplicația își ascunde panoul
  if (openId !== id) { menuOpen = false; sheet.scrollTop = 0 }
  openId = id
  renderSheet(id)
  map.easeTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), p.type === 'stage' ? 17 : 17.8), pitch: 62, duration: calm ? 0 : 1200, easing: ease,
    padding: sheetPadding() })
}

// fișa unui prieten sau a întâlnirii (friends.ts) folosește aceeași foaie
let extraClose: (() => void) | null = null
const dropExtra = () => { const f = extraClose; extraClose = null; f?.() }
function openSheet(html: string, bind: (el: HTMLElement) => void, onClose: () => void) {
  if (openId) { tags.get(openId)?.classList.remove('on'); openId = null; send({ type: 'placeClosed', payload: undefined }) }
  if (extraClose !== onClose) { dropExtra(); sheet.scrollTop = 0 }
  extraClose = onClose
  const scroll = sheet.scrollTop
  sheet.innerHTML = '<div class="grab" aria-hidden="true"></div>' + html
  sheet.scrollTop = scroll
  sheet.hidden = false
  sheet.querySelector('.x')?.addEventListener('click', closeSheet)
  bind(sheet)
}
const sheetPadding = () => innerWidth >= 900 ? { left: 460, top: INSET.top, right: 0, bottom: INSET.bottom } : { bottom: sheet.offsetHeight + 16, top: INSET.top, left: 0, right: 0 }

function closeSheet() {
  if (!openId && !extraClose) return
  if (openId) { tags.get(openId)?.classList.remove('on'); openId = null; send({ type: 'placeClosed', payload: undefined }) }
  dropExtra()
  sheet.hidden = true
  map.easeTo({ padding: { left: 0, right: 0, top: INSET.top, bottom: INSET.bottom }, duration: calm ? 0 : 700 })
}

const sheet = document.getElementById('sheet') as HTMLElement
// aplicația își ascunde bara de taburi cât fișa e deschisă: orice închidere (loc, prieten, întâlnire, tras în jos) îi spune asta,
// altfel bara rămânea ascunsă după fișa unui prieten și aplicația nu mai avea navigare
// Morph ca tranziția zoom din iOS: fișa reală (cu conținut) e scalată uniform și decupată exact la cercul atins
// (bulina locului, avatarul prietenului), apoi se desface cu arc până la forma ei; la închidere se strânge înapoi în cerc.
// Cercul și fișa trec una în alta (cross-fade) cât au aceeași mărime.
let lastDown: { el: HTMLElement | null; t: number } = { el: null, t: 0 }
let morphSrc: HTMLElement | null = null
let morphAnims: Animation[] = []
addEventListener('pointerdown', e => { lastDown = { el: (e.target as Element).closest?.('.tag, .fr, .meet') as HTMLElement | null, t: performance.now() } }, true)
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
function springEasing(response: number, damping: number) {
  const w = 2 * Math.PI / response
  const f = (t: number) => damping >= 1 ? 1 - Math.exp(-w * t) * (1 + w * t)
    : (() => { const wd = w * Math.sqrt(1 - damping ** 2); return 1 - Math.exp(-damping * w * t) * (Math.cos(wd * t) + damping * w / wd * Math.sin(wd * t)) })()
  let T = 0.1
  while (T < 3 && [0, 0.1, 0.2, 0.3].some(d => Math.abs(1 - f(T + d)) > 0.002)) T += 0.01
  const pts = Array.from({ length: 61 }, (_, i) => +f(T * i / 60).toFixed(4)); pts[60] = 1
  return { easing: `linear(${pts.join(', ')})`, ms: Math.round(T * 1000) }
}
const OPEN = springEasing(0.5, 0.86), CLOSE = springEasing(0.38, 1)
const visualOf = (el: HTMLElement) => (el.querySelector('.dot, .av, .flag') as HTMLElement | null) ?? el
function frames(src: HTMLElement, d: DOMRect) {
  const v = visualOf(src), a = v.getBoundingClientRect(), cs = getComputedStyle(sheet)
  const bx = d.left - sheet.offsetLeft, by = d.top - sheet.offsetTop // ce mută deja transformul fișei (translate(-50%) pe telefon)
  const s = Math.max(a.width / d.width, a.height / d.height), vw = a.width / s, vh = a.height / s, L = (d.width - vw) / 2
  const r = Math.min(parseFloat(getComputedStyle(v).borderTopLeftRadius) || a.height / 2, a.height / 2) / s
  return [
    { translate: `${a.left - d.left - s * L + bx * (1 - s)}px ${a.top - d.top + by * (1 - s)}px`, scale: `${s}`, clipPath: `inset(0px ${d.width - L - vw}px ${d.height - vh}px ${L}px round ${r}px)` },
    { translate: '0px 0px', scale: '1', clipPath: `inset(0px round ${cs.borderRadius})` },
  ]
}
new MutationObserver(() => {
  if (sheet.hidden) send({ type: 'placeClosed', payload: undefined })
  if (reduceMotion.matches) return
  morphAnims.forEach(a => a.cancel()); morphAnims = []
  if (!sheet.hidden) {
    const el = lastDown.el && performance.now() - lastDown.t < 1500 ? lastDown.el : null
    lastDown = { el: null, t: 0 }
    morphSrc = el
    if (!el) return
    sheet.style.transition = 'none'; sheet.style.transformOrigin = '0 0'
    const geo = sheet.animate(frames(el, sheet.getBoundingClientRect()), { duration: OPEN.ms, easing: OPEN.easing, fill: 'both' })
    const fadeIn = sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out', fill: 'both' })
    morphAnims = [geo, fadeIn,
      visualOf(el).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' })]
    geo.finished.then(() => { geo.cancel(); fadeIn.cancel(); sheet.style.transition = ''; sheet.style.transformOrigin = '' }, () => {})
  } else if (morphSrc?.isConnected) {
    const src = morphSrc; morphSrc = null
    // tranziția de ascundere abia începe: fișa e încă în poziția deschisă, o măsurăm și o ținem vizibilă cât se strânge în cerc
    const d = sheet.getBoundingClientRect(), base = getComputedStyle(sheet).transform
    sheet.style.transition = 'none'; sheet.style.transformOrigin = '0 0'
    const t0 = Math.max(0, CLOSE.ms - 170)
    const geo = sheet.animate(frames(src, d).reverse().map(k => ({ ...k, transform: base, visibility: 'visible' })), { duration: CLOSE.ms, easing: CLOSE.easing, fill: 'forwards' })
    morphAnims = [geo, sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, delay: t0, easing: 'ease-in', fill: 'both' }),
      visualOf(src).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, delay: t0, easing: 'ease-out', fill: 'backwards' })]
    geo.finished.then(() => {
      morphAnims.forEach(a => a.cancel()); morphAnims = []
      requestAnimationFrame(() => { sheet.style.transition = ''; sheet.style.transformOrigin = '' })
    }, () => {})
  }
}).observe(sheet, { attributes: true, attributeFilter: ['hidden'] })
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
    ${friends?.hereHtml(id) ?? ''}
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

// Supabase care nu răspunde nu are voie să țină harta (și poziția omului) blocată: după 5 s mergem mai departe fără el.
const within = <T,>(p: PromiseLike<T>, ms = 5000) => Promise.race([Promise.resolve(p), new Promise<null>(r => setTimeout(() => r(null), ms))])

async function placesFromFile() {
  const g = JSON.parse((await import('../../shared/data/places.geojson?raw')).default)
  places = g.features.map((f: any) => ({ ...f.properties, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], open: true }))
  menu = (await import('../../shared/data/menu.json')).default as MenuItem[]
}

async function load() {
  if (db) {
    const first = await within(Promise.all([db.from('places').select('*'), db.from('queues').select('*'), db.from('menu_items').select('*')]))
    if (first && first[0].data?.length) {
      const [pl, qu, mi] = first
      for (const r of first) if (r.error) console.error(r.error.message)
      places = pl.data as Place[]; menu = (mi.data ?? []) as MenuItem[]
      for (const q of (qu.data ?? []) as Queue[]) queues.set(q.place_id, q)
    } else {
      // locurile din fișier, fără cozi: cifrele vin doar din bază, le primim prin realtime când își revine
      console.warn('Supabase nu răspunde: locurile din places.geojson, fără cozi')
      await placesFromFile()
    }
    const ch = db.channel('map')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queues' }, e => { const q = e.new as Queue; if (q?.place_id) { queues.set(q.place_id, q); paint() } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, e => { const m = e.new as MenuItem; if (m?.id) { menu = [...menu.filter(x => x.id !== m.id), m]; paint() } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'places' }, e => { const p = e.new as Place; if (p?.id) { places = places.map(x => x.id === p.id ? p : x); paint() } })
    {
      const cr = await within(db.from('crowd').select('*'))
      for (const c of (cr?.data ?? []) as CrowdCell[]) crowd.set(c.cell_id, c)
      ch.on('postgres_changes', { event: '*', schema: 'public', table: 'crowd' }, e => { const c = e.new as CrowdCell; if (c?.cell_id) { crowd.set(c.cell_id, c); drawCrowd() } })
    }
    {
      const st = await within(db.from('sim_state').select('sim_time').maybeSingle())
      if (st?.data) { simTime = Date.parse(st.data.sim_time); simLive = true }
      ch.on('postgres_changes', { event: '*', schema: 'public', table: 'sim_state' }, e => { const s = e.new as { sim_time?: string }; if (s?.sim_time) { simTime = Date.parse(s.sim_time); simLive = true } })
    }
    ch.subscribe()
  } else {
    // shortcut: fără chei Supabase (local sau pe Vercel), citim locurile din fișier și inventăm cozi ca să se vadă designul; dispare când pui cheile
    await placesFromFile()
    const fake = () => { for (const p of places) if (!NEUTRAL.includes(p.type)) { const w = Math.max(0, (queues.get(p.id)?.wait_min ?? Math.random() * 18) + (Math.random() - 0.5) * 4); queues.set(p.id, { place_id: p.id, people: 0, wait_min: w, wait_min_15: w + 2, trend: 'up', updated_at: '' }) } paint() }
    fake(); setInterval(fake, 3000)
  }
  for (const p of places) angles.set(p.id, facing(p, pathPts))
}

map.on('load', async () => {
  // harta noastră, nu o hartă de oraș: fără numele de străzi și localități de sub festival
  // fundalul de oraș ca Apple Maps pe întuneric: uscat gri cărbune, apă albastru închis, parcuri verzi stinse, drumuri gri mai deschise, fără contururi
  const B = THEME.base
  const hide = (id: string) => map.setLayoutProperty(id, 'visibility', 'none')
  for (const l of map.getStyle().layers) {
    const id = l.id
    if (l.type === 'symbol' || /case|boundary/.test(id)) hide(id)
    else if (l.type === 'background') map.setPaintProperty(id, 'background-color', THEME.bg)
    else if (l.type === 'fill') map.setPaintProperty(id, 'fill-color', /water/.test(id) ? THEME.water : /park|landcover/.test(id) ? B.park : id === 'building-top' ? B.buildingTop : id === 'building' ? B.building : B.landuse)
    else if (l.type === 'line') {
      const c = /waterway/.test(id) ? THEME.water : /rail/.test(id) ? B.rail : /mot|trunk/.test(id) ? B.highway : /pri|sec/.test(id) ? B.major : B.minor
      map.setPaintProperty(id, 'line-color', c); map.setPaintProperty(id, 'line-opacity', /path/.test(id) ? 0.6 : 1)
    }
  }
  map.setSky({ 'sky-color': THEME.bg, 'horizon-color': THEME.bg, 'fog-color': THEME.bg, 'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75 })
  map.setLight({ anchor: 'map', position: [1.3, 180, 70], intensity: 0.35, color: '#FFFFFF' })
  map.setPadding({ top: INSET.top, bottom: INSET.bottom, left: 0, right: 0 })
  await load()
  // three.js vine într-un fișier separat: harta pornește fără să-l aștepte la descărcare
  if (places.length) models = await import('./models').then(m => m.placeModels(map, places.find(p => p.id === 'gate-a') ?? places[0]), e => { console.warn('modele 3D', e); return null })
  const site = places.filter(p => p.type !== 'station')
  const zones = crowdZones(places)
  // lățime în metri la orice zoom: m1 pe promenade, m2 pe aleile mici
  const metres = (m1: number, m2: number) => ['interpolate', ['exponential', 2], ['zoom'], 14, ['case', ['get', 'main'], m1 / 8, m2 / 8], 22, ['case', ['get', 'main'], m1 * 32, m2 * 32]] as any

  let ring: number[][] = []
  if (site.length) {
    ring = siteRing(places, pathPts)
    const gate = places.find(p => p.id === 'gate-a') ?? site[0], k = metersToLngLat(gate.lat)
    const wheelLL = [gate.lng + WHEEL_AT[0] * k.kx, gate.lat + WHEEL_AT[1] * k.ky]
    const l = lamps(places, pathFC.features.filter(f => f.properties?.main).map(f => f.geometry.coordinates))
    map.addSource('ground', { type: 'geojson', data: fc([{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }]) })
    map.addLayer({ id: 'ground', type: 'fill', source: 'ground', paint: { 'fill-color': THEME.ground } })
    map.addSource('decor', { type: 'geojson', data: fc(fence(ring)) })
    models?.setSpots([...trees(places, pathPts, ring, zones, [wheelLL]), ...outskirts(places, ring), ...l.spots, { lng: wheelLL[0], lat: wheelLL[1], kind: 'wheel' }], ['pine', 'car', 'lamp', 'wheel'])
    map.addSource('people', { type: 'geojson', data: fc(people(places, pathPts)) })
  }
  map.addSource('crowd-zones', { type: 'geojson', data: fc(zones) })
  map.addLayer({ id: 'crowd-zones', type: 'fill', source: 'crowd-zones', paint: { 'fill-color': THEME.zone } })

  map.addSource('paths', { type: 'geojson', data: pathFC })
  map.addLayer({ id: 'paths', type: 'line', source: 'paths', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': THEME.path, 'line-width': metres(11, 5) } })
  map.addSource('route', { type: 'geojson', data: fc([]) })
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const
  // ca în Google Maps: banda verde are contur închis ca să se vadă peste alei, iar capătul e un punct clar
  const isLine: maplibregl.FilterSpecification = ['==', ['geometry-type'], 'LineString'], isEnd: maplibregl.FilterSpecification = ['==', ['geometry-type'], 'Point']
  map.addLayer({ id: 'route-casing', type: 'line', source: 'route', filter: isLine, layout: round, paint: { 'line-color': THEME.onAccent, 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 8, 19, 14] } })
  map.addLayer({ id: 'route', type: 'line', source: 'route', filter: isLine, layout: round, paint: { 'line-color': THEME.accent, 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 5, 19, 9] } })
  map.addLayer({ id: 'route-end', type: 'circle', source: 'route', filter: isEnd, paint: { 'circle-color': THEME.accent, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 15, 6, 19, 10],
    'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 3, 'circle-pitch-alignment': 'map' } })
  if (map.getSource('people')) map.addLayer({ id: 'people', type: 'circle', source: 'people', paint: {
    'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 15, 0.5, 18, 1.5, 20, 4],
    'circle-color': THEME.crowdDense, 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 15, 0.12, 17.5, 0.3] } })

  if (mode === 'admin') {
    map.addSource('crowd', { type: 'geojson', data: fc([]) })
    map.addLayer({ id: 'crowd', type: 'heatmap', source: 'crowd', paint: {
      'heatmap-weight': ['interpolate', ['linear'], ['get', 'people'], 0, 0, 150, 1],
      'heatmap-radius': ['interpolate', ['exponential', 2], ['zoom'], 15, 18, 18, 120],
      'heatmap-opacity': 0.7,
      'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.45, 'rgba(0,0,0,0)', 0.6, C.mid + 'b0', 0.85, C.bad] } }) // fără verde: zonele liniștite nu se colorează, doar aglomerația
    drawCrowd()
  }
  // mulțimea live în 3D, sub standuri; în modul user înlocuiește puncticele statice cât timp vin date
  map.addSource('blocks', { type: 'geojson', data: fc([]) })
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

  // momentul de intrare: harta se ridică în 3D și încadrează conturul festivalului între butoanele de sus și panoul de jos
  if (ring.length) {
    const ll = ring as [number, number][]
    // fitBounds nu ține cont de înclinare (la 55° festivalul ieșea mic): încadrăm măsurând conturul pe ecran, de câteva ori
    const fit = (duration: number) => {
      const start = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }
  const c = map.getContainer()
      const box = { l: 8, t: INSET.top + 8, r: c.clientWidth - 8, b: c.clientHeight - INSET.bottom - 8 }
      if (box.r - box.l < 50 || box.b - box.t < 50) return
      let best = { center: map.getCenter(), zoom: -1, bearing: 0 }
      // alegem rotirea la care festivalul iese cel mai mare (pe telefon: latura lungă pe înălțime)
      // pe telefon înclinăm mai puțin: la 55° adâncimea se turtește și festivalul umple doar o fâșie din înălțime
      const pitch = c.clientWidth < c.clientHeight ? 50 : 55
      for (let bearing = -90; bearing <= 90; bearing += 15) {
      map.jumpTo({ center: ll[0], zoom: 15, pitch, bearing })
      for (let i = 0; i < 8; i++) {
        const xy = ll.map(q => map.project(q)), xs = xy.map(p => p.x), ys = xy.map(p => p.y)
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
        const mid = map.project(map.getCenter())
        const center = map.unproject([mid.x + (x0 + x1) / 2 - (box.l + box.r) / 2, mid.y + (y0 + y1) / 2 - (box.t + box.b) / 2])
        map.jumpTo({ center, zoom: map.getZoom() + Math.log2(Math.min((box.r - box.l) / (x1 - x0), (box.b - box.t) / (y1 - y0))) })
      }
      if (map.getZoom() > best.zoom + 0.05) best = { center: map.getCenter(), zoom: map.getZoom(), bearing }
      }
      const end = { ...best, pitch }
      if (calm || !duration) return map.jumpTo(end)
      map.jumpTo(start); map.easeTo({ ...end, duration, easing: ease })
    }
    fit(2200)
    // WebView-ul își poate primi mărimea după încărcare: reîncadrăm până pune omul degetul pe hartă
    const refit = () => fit(0)
    map.on('resize', refit)
    map.once('dragstart', () => map.off('resize', refit)); map.once('zoomstart', e => { if (e.originalEvent) map.off('resize', refit) })
  }

  // pe telefon ciupești și rotești cu degetele: butoanele de zoom doar în panou (admin), cu mouse
  if (mode === 'admin' && matchMedia('(pointer: fine)').matches) map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')

  send({ type: 'ready', payload: undefined })
  const gate = places.find(p => p.id === 'gate-a')
  if (mode === 'user' && gate) {
    // omul: punct albastru pe care îl tragi cu mouse-ul sau cu degetul
    const el = Object.assign(document.createElement('div'), { className: 'me', title: 'Trage ca să te muți' })
    me = new maplibregl.Marker({ element: el, draggable: true }).setLngLat([gate.lng + 0.0002, gate.lat]).addTo(map)
    const report = () => { const { lng, lat } = me!.getLngLat(); send({ type: 'positionChanged', payload: { lng, lat } }); updateNav(); friends?.meMoved() }
    let last = 0
    me.on('drag', () => { const t = performance.now(); if (t - last > 150) { last = t; report() } })
    me.on('dragstart', () => el.classList.add('held'))
    me.on('dragend', () => { el.classList.remove('held'); report() })
    report()
    friends = createFriends({ map, db, places: () => places, me: () => me?.getLngLat() ?? null, clock, calm, send, openSheet, closeSheet,
      focus: (at, zoom) => map.easeTo({ center: [at.lng, at.lat], zoom: Math.max(map.getZoom(), zoom), pitch: Math.max(map.getPitch(), 50), duration: calm ? 0 : 1100, easing: ease, padding: sheetPadding() }),
      route: (coords, name) => showRoute(coords, undefined, name), tag: id => tags.get(id) })
    friends.install()
  }
})
let friends: ReturnType<typeof createFriends> | null = null

// aglomerația (siluete 3D peste tot, hartă termică în panou): simulatorul scrie ~100 de celule odată, deci desenăm cel mult o dată pe secundă
let crowdTimer = 0
function drawCrowd() {
  if (crowdTimer) return
  crowdTimer = setTimeout(() => {
    crowdTimer = 0
    const cells = [...crowd.values()]
    models?.setSpots(crowdFigures(cells, places, queues, angles, pathLines), ['person'])
    if (cells.length && map.getLayer('people')) map.setLayoutProperty('people', 'visibility', 'none')
    src('crowd')?.setData(fc(cells.map(c => ({ type: 'Feature', properties: { people: c.people }, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } }))))
  }, 1000)
}

const embedded = () => window.parent !== window || !!(window as { ReactNativeWebView?: unknown }).ReactNativeWebView
document.body.classList.toggle('embedded', embedded())
// navigarea: traseul se scurtează cât mergi, iar sus apare timpul rămas
let nav: { coords: Coord[]; name: string } | null = null
const navEl = Object.assign(document.createElement('div'), { className: 'nav', hidden: true })
navEl.setAttribute('role', 'status'); document.body.append(navEl)
const navText = document.createElement('span'), navEnd = Object.assign(document.createElement('button'), { type: 'button', className: 'end', textContent: 'Gata' })
navEnd.addEventListener('click', () => clearRoute()); navEl.append(navText, navEnd)
const metersBetween = (a: Coord, b: Coord) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180), (b[1] - a[1]) * 111320)
const drawRoute = (coords: Coord[]) => src('route')?.setData(fc([{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } },
  { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: coords[coords.length - 1] } }]))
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

/** label: traseu pornit din hartă (prieten, întâlnire); aplicația nu-l știe, deci harta își arată singură banda */
function showRoute(coords: Coord[], placeId?: string, label?: string) {
  if (coords.length < 2) return
  closeSheet() // ca în Apple Maps: fișa face loc traseului
  drawRoute(coords)
  // în aplicație banda e a lui Radu (INTERFATA.md): harta doar scurtează traseul
  if (mode === 'user') { if (placeId) tags.get(placeId)?.classList.add('on'); nav = { coords, name: label ?? places.find(p => p.id === placeId)?.name ?? 'destinație' }; navEl.hidden = embedded() && !label; updateNav() }
  frameRoute(coords)
}
/** încadrează tot traseul (de la tine la destinație) în zona liberă dintre benzile aplicației, ca prezentarea traseului din Google Maps.
 *  fitBounds aduna marginile aplicației de două ori (sunt deja în map.setPadding) și nu ținea cont de înclinare: de aici zoom-ul foarte departe */
function frameRoute(coords: Coord[]) {
  const c = map.getContainer(), side = Math.min(48, c.clientWidth * 0.12)
  // +56 sus: eticheta destinației stă ridicată deasupra punctului
  const box = { l: side, t: INSET.top + (navEl.hidden ? 24 : 76) + 56, r: c.clientWidth - side, b: c.clientHeight - INSET.bottom - 56 }
  if (box.r - box.l < 50 || box.b - box.t < 50) return
  const start = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }
  // înclinat (minPitch e 45 în aplicație): se văd clădirile 3D, dar drumul rămâne citeț de la un capăt la altul
  map.jumpTo({ center: coords[coords.length - 1], zoom: 17, pitch: 45, bearing: start.bearing })
  for (let i = 0; i < 6; i++) {
    const xy = coords.map(q => map.project(q)), xs = xy.map(p => p.x), ys = xy.map(p => p.y)
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const mid = map.project(map.getCenter())
    const center = map.unproject([mid.x + (x0 + x1) / 2 - (box.l + box.r) / 2, mid.y + (y0 + y1) / 2 - (box.t + box.b) / 2])
    const k = Math.min((box.r - box.l) / Math.max(1, x1 - x0), (box.b - box.t) / Math.max(1, y1 - y0))
    map.jumpTo({ center, zoom: Math.min(18.5, map.getZoom() + Math.log2(k)) })
  }
  const end = { center: map.getCenter(), zoom: map.getZoom(), pitch: 45, bearing: start.bearing }
  if (calm) return
  map.jumpTo(start); map.easeTo({ ...end, duration: 1000, easing: ease })
}
const clearRoute = () => { src('route')?.setData(fc([])); nav = null; navEl.hidden = true; tags.forEach((el, id) => id !== openId && el.classList.remove('on')) }

onMessage(msg => {
  if (friends?.handle(msg)) return
  if (msg.type === 'setPosition') { me?.setLngLat([msg.payload.lng, msg.payload.lat]); updateNav(); friends?.meMoved() }
  else if (msg.type === 'showRoute') showRoute(msg.payload.route, msg.payload.place_id)
  else if (msg.type === 'clearRoute') clearRoute()
  else if (msg.type === 'focusPlace') select(msg.payload.place_id)
  else if (msg.type === 'setFilter') { filter = msg.payload.types.length ? msg.payload.types : null; paint() }
  else console.log('[-> map]', msg)
})
