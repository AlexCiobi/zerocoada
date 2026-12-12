// Locurile și decorul ca modele 3D (map/models/*.pipe → sculta → public/models/*.glb), desenate cu three.js peste hartă.
// Materialele cu nume au rol: „queue” ia culoarea cozii, „paint” culoarea locului / a obiectului; restul rămân cum vin din model.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import * as maplibregl from 'maplibre-gl'
import type { Place } from '../../shared/types'
import type { Spot } from './scene'

// aceeași mărire ca vechiul decor din scene.ts (să se vadă de pe telefon)
const S = 1.6, H = 1.35
// nuanțe stinse, din aceeași familie cu fundalul (DESIGN.md); lumina vine doar din accente
const PAINT = ['#4E5C8E', '#6E4F80', '#3F6E69', '#7D6C4A', '#5A5A72', '#4A6C9E']
const CLOSED = new THREE.Color('#3A3A48')
const PLACE_KEYS = ['stage-main', 'stage-small', 'bar', 'food', 'wc', 'water', 'topup', 'gate', 'medical', 'station']
const DECOR: Record<string, { max: number; scale: number }> = { tree: { max: 600, scale: 1 }, pine: { max: 300, scale: 1 }, lamp: { max: 200, scale: 1 }, car: { max: 400, scale: 1.25 }, tent: { max: 400, scale: 1.25 }, person: { max: 2500, scale: 1.6 }, wheel: { max: 1, scale: 1 } }
export const modelKey = (p: Place) => (p.type === 'stage' ? (p.id === 'stage-main' ? 'stage-main' : 'stage-small') : p.type)

const Y_UP_TO_Z_UP = new THREE.Matrix4().makeRotationX(Math.PI / 2)
const RIM = new THREE.Color('#6F7CD6')
// finisajul „machetă”: baza mai închisă (ocluzie falsă, obiectul stă pe pământ) și o lumină rece pe contur,
// ca siluetele să se despartă de fundalul închis. Doar pe materialele care nu luminează singure.
function refine<M extends THREE.MeshStandardMaterial>(mat: M): M {
  if (mat.emissive.getHex() !== 0 || mat.userData.refined) return mat
  mat.userData.refined = true
  mat.onBeforeCompile = sh => {
    sh.uniforms.rimColor = { value: RIM }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHgt;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 zw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        zw = instanceMatrix * zw;
      #endif
      vHgt = (modelMatrix * zw).z;`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHgt;\nuniform vec3 rimColor;').replace('#include <opaque_fragment>', `
      outgoingLight *= mix(0.45, 1.0, smoothstep(0.0, 2.8, vHgt));
      float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 4.0);
      outgoingLight += rimColor * rim * 0.16;
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey = () => 'refined'
  return mat
}
// un glb → câte o geometrie pe material (puține apeluri de desenare, contează pe telefon)
function flatten(root: THREE.Object3D): { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }[] {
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
  return [...byMat.values()].map(({ mat, geos }) => ({ geo: mergeGeometries(geos)!, mat: refine(mat) }))
}

export function placeModels(map: maplibregl.Map, origin: { lng: number; lat: number }) {
  const k = { x: 111320 * Math.cos((origin.lat * Math.PI) / 180), y: 111320 }
  const xy = (lng: number, lat: number) => [(lng - origin.lng) * k.x, (lat - origin.lat) * k.y] as const
  const scene = new THREE.Scene(), camera = new THREE.Camera(), world = new THREE.Group()
  scene.add(world)
  scene.add(new THREE.HemisphereLight('#9AA0D0', '#0E0E14', 0.75))
  // luna aruncă umbre reale (o singură hartă de umbre, recalculată doar când se schimbă ceva)
  const moon = new THREE.DirectionalLight('#DDE3FF', 1.7); moon.castShadow = true
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.25
  scene.add(moon, moon.target)
  const warm = new THREE.DirectionalLight('#FFB37A', 0.25); warm.position.set(80, -40, 40); scene.add(warm)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.8, depthWrite: false }))
  ground.receiveShadow = true; ground.position.z = 0.03; scene.add(ground)
  let framed = false
  // umbrele acoperă zona festivalului (+ o margine); campingul și parcarea rămân fără, nu se văd oricum de aproape
  function frameShadows(places: Place[]) {
    if (framed || !places.length) return
    const pts = places.map(p => xy(p.lng, p.lat)), xs = pts.map(q => q[0]), ys = pts.map(q => q[1])
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
    const half = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 90
    moon.target.position.set(cx, cy, 0); moon.position.set(cx - 220, cy - 150, 360)
    Object.assign(moon.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 900 }); moon.shadow.camera.updateProjectionMatrix()
    ground.position.set(cx, cy, 0.03); ground.scale.set(half * 2, half * 2, 1)
    framed = true
  }
  const shadowsDirty = () => { if (renderer) renderer.shadowMap.needsUpdate = true }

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
      else if (mat.name === 'paint') { mt = refine(Object.assign(mat.clone(), { userData: {} })); mt.color.set(PAINT[i % PAINT.length]) }
      const mesh = new THREE.Mesh(geo, mt); mesh.castShadow = mesh.receiveShadow = true; model.add(mesh)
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
    const { places, angles, color } = want, seen = new Set<string>()
    frameShadows(places)
    places.forEach((p, i) => {
      const key = modelKey(p); if (!parts.has(key)) return
      let it = items.get(p.id); if (!it) { it = build(p, key, i); items.set(p.id, it); world.add(it.root) }
      seen.add(p.id)
      it.root.rotation.z = angles.get(p.id) ?? 0
      const col = p.open ? new THREE.Color(color(p)) : CLOSED
      for (const q of it.queue) { q.color.copy(col); q.emissive.copy(col).multiplyScalar(p.open ? 0.55 : 0) }
    })
    for (const [id, it] of items) it.root.visible = seen.has(id)
    shadowsDirty()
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
        const im = new THREE.InstancedMesh(geo, mt, cfg.max); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = kind !== 'person'; im.userData.tinted = tinted; im.userData.leaf = mat.name !== 'paint'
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
        if (im.userData.tinted) im.setColorAt(i, im.userData.leaf ? tint.setScalar(0.8 + ((i * 37) % 11) / 25) : tint.set(sp.color ?? '#8E8EA2'))
      }
    }
    for (const im of meshes) { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true }
    shadowsDirty()
  }

  const mvp = new THREE.Matrix4(), inv = new THREE.Matrix4(), shift = new THREE.Matrix4(), eye = new THREE.Vector4()
  const layer: maplibregl.CustomLayerInterface = {
    id: 'models', type: 'custom', renderingMode: '3d',
    onAdd(_m, gl) {
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true })
      renderer.autoClear = false
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true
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
  const load = (key: string) => loader.loadAsync(`${import.meta.env.BASE_URL}models/${key}.glb`).then(g => { parts.set(key, flatten(g.scene)) }, e => console.warn('model', key, e))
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
