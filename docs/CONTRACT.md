# Contractul ZeroCoadă

Doar Alexandru modifică acest fișier. Toți ceilalți îl respectă exact: nume de tabele, coloane, id-uri, mesaje.

## 1. Ceasul festivalului
Toată lumea ia ora din `sim_state.sim_time`, nu din ceasul telefonului. Simulatorul pornește la 20:00 în ziua festivalului și avansează cu 1 minut de festival pe secundă reală (viteza x60). Programul artiștilor, trenurile, orele de ridicare și estimările folosesc ora aceasta.

## 2. Id-uri
Id-urile locurilor sunt texte fixe: `bar-1`..`bar-6`, `food-1`..`food-4`, `wc-1`..`wc-4`, `water-1`..`water-3`, `topup-1`..`topup-2`, `gate-a`..`gate-c`, `med-1`, `stage-main`, `stage-2`, `station`. Le stabilește Omul 2 în `shared/data/places.geojson`. Produsele au slug-uri fixe: `cola`, `fanta`, `apa`, `bere`, `pizza`, `burger`, `shaorma`, `hotdog`, `cartofi`.

## 3. Tabele
| Tabel | Coloane | Scrie | Citește |
|---|---|---|---|
| `places` | id, type (`bar` `food` `wc` `water` `topup` `gate` `medical` `stage` `station`), name, lng, lat, zone, servers, service_sec, open | seed (Omul 4), panoul (open, servers) | toți |
| `menu_items` | id, place_id, product, name, category (`drink` `food`), price_lei, prep_sec, vegan, in_stock | seed, ecranul barmanilor (in_stock) | api, app, map |
| `lineup` | id, stage_id, artist, starts_at, ends_at | seed | api, sim, app |
| `transport` | id, mode (`train` `bus` `shuttle`), destination, departs_at, from_place_id, capacity, booked, expected_load | seed, sim (expected_load), app (booked) | app, api, panou |
| `queues` | place_id (cheie), people, wait_min, wait_min_15, trend (`up` `down` `flat`), updated_at | sim | map, api, app, panou |
| `crowd` | cell_id (cheie), lng, lat, people, updated_at | sim | map, panou |
| `users` | id, name, squad_code, lng, lat, updated_at | app | sim, map |
| `reservations` | id, user_id, place_id, eta, created_at | api (`/api/go`) | api (engine), sim |
| `orders` | id, user_id, place_id, items (json: `[{menu_item_id, qty}]`), total_lei, pickup_at, status (`new` `ready` `picked`), code, created_at | app, ecranul barmanilor (status) | app, panou |
| `transport_bookings` | id, user_id, transport_id, slot_at, code, created_at | app | panou, sim |
| `reports` | id, user_id, place_id, kind (`long_queue` `out_of_stock` `dirty` `no_water` `other`), text, alert_id, created_at | app, api (chat) | api |
| `alerts` | id, kind, place_id, title, detail, count, status (`open` `team_sent` `closed`), created_at | api, sim (coadă peste 15 min) | panou |
| `messages` | id, zone, title, body, kind (`info` `offer` `warning`), created_at | panou | app |
| `sos` | id, user_id, lng, lat, kind, status, created_at | app | panou |
| `sim_state` | id=1, running, mode (`no_app` `app`), adoption (0-1), speed, scenario, sim_time | panou (comenzi), sim (sim_time) | toți |
| `sim_runs` | id, kind (`forward` `compare`), scenario, minutes, status (`pending` `done`), result (json), created_at | panou (cerere), sim (rezultat) | panou |

Actualizări live pornite pe: `queues`, `crowd`, `orders`, `messages`, `alerts`, `sim_state`, `sim_runs`, `menu_items`, `sos`.

Panoul nu vorbește direct cu simulatorul. Scrie un rând `pending` în `sim_runs`, simulatorul îl vede, calculează și pune rezultatul în același rând. Așa merge și când panoul e pe Vercel și simulatorul pe un laptop.

## 4. Calculul (`engine/`)
```
fastest(cerere, stare) -> Optiune[]   (maximum 3, ordonate după total_min)

cerere  = { product? , place_type? , position {lng,lat}, max_price?, vegan?, now }
stare   = { places, menu_items, queues, reservations }
Optiune = { place_id, name, walk_min, queue_min, prep_min, total_min, price_lei, route [[lng,lat],...] }

route(from, to) -> [[lng,lat],...]     walkMin(from, to) -> număr
```
- Drumul: cel mai scurt drum pe aleile din `shared/data/paths.geojson` (Dijkstra), cu 75 m pe minut. Dacă nu există alee, linie dreaptă înmulțită cu 1,3.
- Coada la sosire: `oameni_la_sosire = max(0, oameni_acum - serviți_cât_merg) + rezervări_cu_eta_înaintea_ta`, apoi `queue_min = oameni_la_sosire × service_sec / servers / 60`. Dacă `trend` e `up`, se adaugă creșterea estimată din `wait_min_15`.
- Locurile cu `open = false` și produsele cu `in_stock = false` sunt sărite.

## 5. Endpoint-uri (`api/`)
| Endpoint | Primește | Întoarce |
|---|---|---|
| `POST /api/fastest` | `{ product? , place_type?, position, max_price?, vegan?, user_id }` | `{ options: Optiune[] }` |
| `POST /api/go` | `{ user_id, place_id, eta }` | `{ ok }` (scrie în `reservations`) |
| `POST /api/chat` | `{ messages: [{role, content}], user_id, position }` | `{ reply, cards: Card[] }` |
| `POST /api/plan` | `{ scenario, before, after }` (cifre din `sim_runs.result`) | `{ summary, actions: [{title, detail, place_id?}] }` |
| `POST /api/grupeaza` | nimic (citește `reports` fără `alert_id`) | `{ alerts_created }` |

`Card` = `{ type: 'place', option: Optiune }` sau `{ type: 'transport', transport_id, text }` sau `{ type: 'lineup', artist, starts_at, stage_id }` sau `{ type: 'plan', steps: [{time, text, place_id?}] }`.

## 6. Mesajele hărții
Forma: `{ source: 'zerocoada', type, payload }`. În aplicație trec prin WebView (`injectJavaScript` spre hartă, `window.ReactNativeWebView.postMessage` spre aplicație). Pe web trec prin `iframe.contentWindow.postMessage` și `window.parent.postMessage`. Omul 2 scrie o funcție `send()` care alege singură canalul.

| Direcție | type | payload |
|---|---|---|
| spre hartă | `setPosition` | `{lng, lat}` |
| spre hartă | `showRoute` | `{place_id, route}` |
| spre hartă | `clearRoute` | nimic |
| spre hartă | `focusPlace` | `{place_id}` |
| spre hartă | `setFilter` | `{types: [...]}` |
| de la hartă | `ready` | nimic |
| de la hartă | `placeClicked` | `{place_id}` |
| de la hartă | `positionChanged` | `{lng, lat}` |

Linkul hărții: `MAP_URL?mode=user` (telefon, cu poziție și trasee) și `MAP_URL?mode=admin` (panou, cu aglomerația pornită și fără poziție).

## 7. Rezultatul unei rulări de simulator (`sim_runs.result`)
```
forward: { before: Kpi, after: Kpi, per_place: [{place_id, wait_before, wait_after}], transport: [{transport_id, expected_load, capacity}] }
compare: { no_app: [{t, avg_wait}], app: [{t, avg_wait}], adoption }
Kpi = { avg_wait_min, max_wait_min, worst_place_id, people_leaving_30 }
```
