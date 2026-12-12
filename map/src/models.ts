// Locurile și decorul ca modele 3D (map/models/*.pipe → sculta → public/models/*.glb), desenate cu three.js peste hartă.
// Materialele cu nume au rol: „queue” arată doar dacă locul e deschis, „paint” culoarea locului / a obiectului; restul rămân cum vin din model.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import * as maplibregl from 'maplibre-gl'
import type { Place } from '../../shared/types'
import type { Spot } from './scene'
import { THEME } from './theme'

// aceeași mărire ca vechiul decor din scene.ts (să se vadă de pe telefon)
const S = 1.6, H = 1.35
const PAINT = THEME.paint
// materialele din modele, recolorate din THEME: gri mat neutru, fără lumini proprii (stil Apple Maps dark)
const RESTYLE: Record<string, string> = {
  clay: THEME.building2, clay2: THEME.building, white: THEME.buildingLight, tent: THEME.canopy, roof: THEME.canopy, queue: THEME.canopy,
  steel: THEME.steel, alu: THEME.steel, deck: THEME.steel, edge: THEME.building, warm: THEME.building, bulb: THEME.buildingLight, lit: THEME.buildingLight,
  screen: THEME.steel, siren: THEME.building, drop: THEME.building, tank: THEME.building2, water: THEME.building, cross: THEME.bad, pine: THEME.tree, leaf: THEME.tree,
}
const PLACE_KEYS = ['stage-main', 'stage-small', 'bar', 'food', 'wc', 'water', 'topup', 'gate', 'medical', 'station']
const DECOR: Record<string, { max: number; scale: number }> = { pine: { max: 600, scale: 1 }, lamp: { max: 200, scale: 1 }, car: { max: 400, scale: 1.25 }, tent: { max: 400, scale: 1.25 }, person: { max: 2500, scale: 1.6 }, wheel: { max: 1, scale: 1 } }
export const modelKey = (p: Place) => (p.type === 'stage' ? (p.id === 'stage-main' ? 'stage-main' : 'stage-small') : p.type)

const Y_UP_TO_Z_UP = new THREE.Matrix4().makeRotationX(Math.PI / 2)
// finisajul „machetă”: baza mai închisă (ocluzie falsă, obiectul stă pe pământ); fără contur colorat
function refine<M extends THREE.MeshStandardMaterial>(mat: M): M {
  if (mat.emissive.getHex() !== 0 || mat.userData.refined) return mat
  mat.userData.refined = true
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHgt;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 zw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        zw = instanceMatrix * zw;
      #endif
      vHgt = (modelMatrix * zw).z;`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHgt;').replace('#include <opaque_fragment>', `
      outgoingLight *= mix(0.55, 1.0, smoothstep(0.0, 2.8, vHgt));
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey = () => 'refined'
  return mat
}
// un glb → câte o geometrie pe material (puține apeluri de desenare, contează pe telefon)
// culoarea unui material după tipul locului (perete / acoperiș / detaliu), altfel din RESTYLE
function tone(key: string, name: string): string | undefined {
  const k = THEME.kinds[key]; if (!k) return RESTYLE[name]
  if (name === 'clay') return '#' + new THREE.Color(k.wall).multiplyScalar(0.72).getHexString() // baza, mai închisă
  if (name === 'clay2' || name === 'white' || name === 'alu') return k.wall
  if (name === 'tent' || name === 'roof' || name === 'queue') return k.roof
  if (name === 'edge' || name === 'warm' || name === 'screen' || name === 'cross' || name === 'drop' || name === 'siren') return k.trim
  return RESTYLE[name]
}
function flatten(root: THREE.Object3D, key = ''): { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }[] {
  root.updateMatrixWorld(true)
  const byMat = new Map<string, { mat: THREE.MeshStandardMaterial; geos: THREE.BufferGeometry[] }>()
  root.traverse(n => {
    const mesh = n as THREE.Mesh; if (!mesh.isMesh) return
    const mat = mesh.material as THREE.MeshStandardMaterial
    let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a)
    g = g.applyMatrix4(mesh.matrixWorld).applyMatrix4(Y_UP_TO_Z_UP)
    const e = byMat.get(mat.name) ?? { mat, geos: [] }; e.geos.push(g); byMat.set(mat.name, e)
  })
  return [...byMat.values()].map(({ mat, geos }) => {
    const c = tone(key, mat.name)
    if (c) { mat.color.set(c); mat.emissive.set(0) }
    mat.roughness = Math.max(mat.roughness, 0.85); mat.metalness = 0 // mat, fără reflexii
    return { geo: mergeGeometries(geos)!, mat: refine(mat) }
  })
}

export function placeModels(map: maplibregl.Map, origin: { lng: number; lat: number }) {
  const k = { x: 111320 * Math.cos((origin.lat * Math.PI) / 180), y: 111320 }
  const xy = (lng: number, lat: number) => [(lng - origin.lng) * k.x, (lat - origin.lat) * k.y] as const
  const scene = new THREE.Scene(), camera = new THREE.Camera(), world = new THREE.Group()
  scene.add(world)
  // o singură lumină moale de sus (cer + lună aproape verticală)
  scene.add(new THREE.HemisphereLight('#E6E4F0', THEME.bg, 0.55))
  // luna doar luminează; fără umbre reale (costă pe telefon), clădirile au doar pata de contact de dedesubt
  const moon = new THREE.DirectionalLight('#FFFFFF', 2.2)
  scene.add(moon, moon.target)
  let framed = false
  // luna bate din același unghi peste tot festivalul: o îndreptăm spre centrul lui
  function frameShadows(places: Place[]) {
    if (framed || !places.length) return
    const pts = places.map(p => xy(p.lng, p.lat)), xs = pts.map(q => q[0]), ys = pts.map(q => q[1])
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
    const half = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 90
    moon.target.position.set(cx, cy, 0); moon.position.set(cx - 220, cy - 140, 300) // din lateral-sus: fețele clădirilor primesc lumini diferite, nu par plate
    framed = true
  }

  const o = maplibregl.MercatorCoordinate.fromLngLat(origin, 0), m = o.meterInMercatorCoordinateUnits()
  // metri locali (x est, y nord, z sus) → Mercator (y spre sud)
  const base = new THREE.Matrix4().makeTranslation(o.x, o.y, o.z).scale(new THREE.Vector3(m, -m, m))
  const parts = new Map<string, ReturnType<typeof flatten>>()
  const items = new Map<string, { root: THREE.Group; queue: THREE.MeshStandardMaterial[] }>()
  const decor = new Map<string, THREE.InstancedMesh[]>()
  let renderer: THREE.WebGLRenderer | null = null
  let want: { places: Place[]; angles: Map<string, number>; color: (p: Place) => string } | null = null
  const spots: Record<string, Spot[]> = {}

  const shadowTex = (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })()

  function build(p: Place, key: string, i: number) {
    const root = new THREE.Group(), model = new THREE.Group(), queue: THREE.MeshStandardMaterial[] = []
    for (const { geo, mat } of parts.get(key)!) {
      let mt = mat
      if (mat.name === 'queue') { mt = mat.clone(); queue.push(mt) }
      else if (mat.name === 'paint') { mt = refine(Object.assign(mat.clone(), { userData: {} })); mt.color.set(['food', 'bar', 'wc'].includes(key) ? PAINT[i % PAINT.length] : THEME.kinds[key]?.roof ?? PAINT[0]) } // standurile au fiecare altă culoare; scenele, poarta etc. rămân în paleta lor
      const mesh = new THREE.Mesh(geo, mt); model.add(mesh)
    }
    // umbra de contact: o pată moale sub clădire, ca să „stea” pe pământ
    const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3())
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 1.3, size.y * 1.3), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }))
    shadow.position.set(c.x, c.y, 0.05)
    root.add(shadow, model)
    const [x, y] = xy(p.lng, p.lat); root.position.set(x, y, 0); root.scale.set(S, S, H)
    return { root, queue }
  }

  function syncPlaces() {
    if (!want) return
    const { places, angles } = want, seen = new Set<string>()
    frameShadows(places)
    places.forEach((p, i) => {
      const key = modelKey(p); if (!parts.has(key)) return
      let it = items.get(p.id); if (!it) { it = build(p, key, i); items.set(p.id, it); world.add(it.root) }
      seen.add(p.id)
      it.root.rotation.z = angles.get(p.id) ?? 0
      // coada se vede pe pin, nu pe acoperiș: aici doar închis/deschis
      for (const q of it.queue) q.color.set(p.open ? THEME.kinds[key]?.roof ?? THEME.canopy : THEME.closed)
    })
    for (const [id, it] of items) it.root.visible = seen.has(id)
  }

  const tmp = new THREE.Object3D(), tint = new THREE.Color()
  function syncDecor(kind: string) {
    const list = spots[kind] ?? [], cfg = DECOR[kind]
    if (!parts.has(kind)) return
    let meshes = decor.get(kind)
    if (!meshes) {
      meshes = parts.get(kind)!.map(({ geo, mat }) => {
        const tinted = mat.name === 'paint' || mat.name === 'leaf' || mat.name === 'pine'
        const mt = tinted ? refine(Object.assign(mat.clone(), { userData: {} })) : mat
        if (mat.name === 'paint') mt.color.set('#ffffff') // culoarea vine pe fiecare instanță
        const im = new THREE.InstancedMesh(geo, mt, cfg.max); im.frustumCulled = false; im.userData.tinted = tinted; im.userData.leaf = mat.name !== 'paint'
        world.add(im); return im
      })
      decor.set(kind, meshes)
    }
    const n = Math.min(list.length, cfg.max)
    for (let i = 0; i < n; i++) {
      const sp = list[i], [x, y] = xy(sp.lng, sp.lat), sc = (sp.s ?? 1) * cfg.scale
      tmp.position.set(x, y, 0); tmp.rotation.set(0, 0, (sp.a ?? 0) - (kind === 'person' ? Math.PI / 2 : 0)); tmp.scale.set(sc, sc, (sp.sz ?? sp.s ?? 1) * cfg.scale); tmp.updateMatrix()
      for (const im of meshes) {
        im.setMatrixAt(i, tmp.matrix)
        // frunzișul variază ușor de la copac la copac; „paint” ia culoarea obiectului
        if (im.userData.tinted) im.setColorAt(i, im.userData.leaf ? tint.setScalar(0.8 + ((i * 37) % 11) / 25) : tint.set(sp.color ?? THEME.paint[0]))
      }
    }
    for (const im of meshes) { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true }
  }

  const mvp = new THREE.Matrix4(), inv = new THREE.Matrix4(), shift = new THREE.Matrix4(), eye = new THREE.Vector4()
  const layer: maplibregl.CustomLayerInterface = {
    id: 'models', type: 'custom', renderingMode: '3d',
    onAdd(_m, gl) {
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true })
      renderer.autoClear = false
      renderer.shadowMap.enabled = false
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1
      const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.25; pm.dispose()
    },
    render(gl, args) {
      if (!renderer) return
      // M = proiecția hărții × metrii noștri; ochiul camerei e punctul pe care M îl trimite la infinit (0,0,1,0)
      mvp.fromArray(args.defaultProjectionData.mainMatrix as unknown as number[]).multiply(base)
      eye.set(0, 0, 1, 0).applyMatrix4(inv.copy(mvp).invert())
      if (Math.abs(eye.w) > 1e-9) camera.position.set(eye.x / eye.w, eye.y / eye.w, eye.z / eye.w)
      camera.updateMatrixWorld()
      camera.projectionMatrix.copy(mvp).multiply(shift.makeTranslation(camera.position.x, camera.position.y, camera.position.z))
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      renderer.resetState()
      renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight) // altfel, după rotirea telefonului, desenează în colț
      renderer.render(scene, camera)
    },
  }

  const loader = new GLTFLoader()
  const load = (key: string) => loader.loadAsync(`${import.meta.env.BASE_URL}models/${key}.glb`).then(g => { parts.set(key, flatten(g.scene, key)) }, e => console.warn('model', key, e))
  const ready = Promise.all(PLACE_KEYS.map(key => load(key).then(() => { syncPlaces(); map.triggerRepaint() })))
  Promise.all(Object.keys(DECOR).map(kind => load(kind).then(() => { syncDecor(kind); map.triggerRepaint() })))

  return {
    layer, ready,
    allPlaces: () => PLACE_KEYS.every(key => parts.has(key)),
    update(places: Place[], angles: Map<string, number>, color: (p: Place) => string) { want = { places, angles, color }; syncPlaces(); map.triggerRepaint() },
    /** decor static sau oameni: înlocuiește toate obiectele de tipurile din listă */
    setSpots(list: Spot[], kinds: string[]) {
      for (const kd of kinds) spots[kd] = []
      for (const sp of list) (spots[sp.kind ?? ''] ??= []).push(sp)
      kinds.forEach(syncDecor); map.triggerRepaint()
    },
  }
}
