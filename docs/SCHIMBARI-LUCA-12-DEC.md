# Schimbările lui Luca, 12 decembrie seara

**Punctul de plecare:** `git pull` pe 12.12 pe la 18:15. Main era la `08c803f` („app: foaia de rezervare fără mov…”).

## Verificarea cu 3 subagenți (app/, map/, dashboard/ + sim/)

- **app/:** n-a găsit probleme reale. Nu există lila, iar consola nu dă erori.
- **map/:** n-a găsit probleme reale.
- **dashboard/ + sim/:** a găsit 3 lucruri, toate reparate în `49f7fbf`.

## `49f7fbf`, 12.12 la 18:32: zoom-ul la „Du-mă aici” și reparațiile subagenților

| Fișier | Ce s-a modificat |
|---|---|
| `map/src/main.ts` | „Du-mă aici” arată tot drumul, de la tine la destinație, ca în Google Maps, fără zoom out mare. Cauza: `fitBounds` aduna de două ori marginile aplicației (erau deja în `map.setPadding`) și nu ținea cont de înclinare. Acum traseul se încadrează măsurat pe ecran, cu harta înclinată la 35°. |
| `map/src/main.ts` | Banda verde a traseului are contur închis (`route-casing`), iar destinația are un punct verde cu margine albă (`route-end`). |
| `dashboard/index.html` | Iconița din tab era lila `#C9BBFF`, acum e verde `#00E05A`. |
| `sim/src/main.ts` | Dacă lipsea `sim_time`, simulatorul pornea cu NaN; acum pornește de la 0. `main()` are `.catch`, deci o eroare la pornire nu mai rămâne neprinsă. |

## `2a7df4c`, 12.12 la 18:41: butonul de chat și fișa locului

| Fișier | Ce s-a modificat |
|---|---|
| `app/src/components/v4/ChatSheet.tsx` | `ChatFab` (butonul care plutea) a devenit `ChatTabButton`, un buton din bara de taburi. |
| `app/src/components/v4/CapsuleTabBar.tsx` | Butonul de chat stă mereu în capătul din dreapta al barei. Pe Hartă, bara se ascunde cât e deschisă fișa unui loc. |
| `app/src/app/(tabs)/_layout.tsx` | Am scos `<ChatFab />`. |
| `app/src/lib/mapLayout.ts`, `app/src/app/(tabs)/harta.tsx` | Câmp nou `sheetOpen` (intern în aplicație, nu e în contract), ca bara să știe când e deschisă fișa locului. |
| `map/src/style.css` | Fișa unui bar sau restaurant e mai compactă (titlu 22 px, cifra cozii 42 px, rândurile meniului și butoanele mai mici), ocupă cel mult 46% din înălțime și coboară peste locul barei de taburi. |
| `map/src/main.ts` | Harta lasă loc corect pentru fișa care a coborât. |

Totul e verificat în browser pe telefon (390×844), fără erori în consolă.

## Reparația de după publicare, 12.12 la ~19:05

| Fișier | Ce s-a modificat |
|---|---|
| `map/src/style.css` | Butonul „i” al hărții (atribuirea) apărea peste fișa coborâtă. Acum se ascunde cât e deschisă fișa. |

## Publicare (12.12, ~19:00, pe contul lui Luca, cu acordul echipei)

| Ce | Link | Detalii |
|---|---|---|
| Aplicația | https://zerocoada-luca.vercel.app | proiect nou `zerocoada-luca`. Folosește harta de mai jos și API-ul https://zerocoada-api.vercel.app. |
| Harta | https://zerocoada-luca-harta.vercel.app | proiect nou `zerocoada-luca-harta`, cu cheile publice Supabase |
| Panoul | https://zerocoada-panou.vercel.app | republicat cu harta nouă |

Verificat live în browser (390×844): intrarea, Acum, Hartă, fișa lui Bar 3 peste bara de taburi și butonul de chat din bară. Consola nu dă erori. API-ul acceptă cereri de pe domeniul nou (CORS `*`).

Linkurile vechi (zerocoada.vercel.app, zerocoada-map.vercel.app) rămân pe versiunea de dinainte până le republică Alexandru și Andrei.

## `cb69f6d`, 12.12 la ~19:30: harta din unghi, fără tabul Comenzi, taburi gata încărcate

| Fișier | Ce s-a modificat |
|---|---|
| `map/src/main.ts` | În aplicație festivalul se vede mereu din unghi, niciodată de sus: `minPitch` 45 (doar în modul `user`, panoul rămâne liber), intrarea pe telefon la 50° (înainte 40°), traseul la 45°. |
| `app/src/app/(tabs)/_layout.tsx` | Tabul Comenzi a dispărut: bara are Acum · Hartă · Plecare + chat. Ecranul de comandă rămâne, dar se deschide doar din butonul „Comandă” din fișa locului de pe hartă. |
| `app/src/app/(tabs)/_layout.tsx` | Toate taburile se montează de la pornire (`lazy: false`): la primul tap pe Plecare datele sunt deja încărcate, fără cerc de încărcare. |
| `app/src/components/v4/CapsuleTabBar.tsx` | Am scos iconița Comenzi din bară. |
| `app/src/components/v4/TopBar.tsx` | Am scos butonul „Comenzi” (punga) din colțul de sus. |
| `app/src/app/(tabs)/comenzi.tsx` | Butonul de înapoi din comandă duce la Hartă (înainte: „Barurile mele”). |

Verificat local și live (390×844): unghiul hărții 50°, 3 taburi + chat. Fluxul hartă → Bar 1 → Comandă → meniul barului → „Hartă” merge. Consola nu dă erori. Aplicația și harta sunt republicate pe https://zerocoada-luca.vercel.app și https://zerocoada-luca-harta.vercel.app.

## `91fe228`, 12.12 la ~20:00: taxi, săgeata de înapoi, tastatura, linkuri fără „luca”

| Fișier | Ce s-a modificat |
|---|---|
| `app/src/app/(tabs)/transport.tsx` | Filtru nou „Taxi” în Plecare: Bolt și Uber spre destinația căutată (implicit Constanța), cu prețul (lei), în cât vine mașina, cât durează drumul, „cerere mare ×1.3” când crește prețul, zona de urcare și butonul „Comandă în Bolt/Uber”. Datele vin din `GET /api/taxi` (al lui Alexandru, CONTRACT §12) și se reîmprospătează la 30 s. |
| `app/src/lib/api.ts` | `taxi(dest, poziție)` pentru `/api/taxi`. |
| `app/src/components/v4/TopBar.tsx` | Săgeată mică de înapoi în stânga sus (ca în aplicațiile iOS), doar unde ai de unde să te întorci. |
| `app/src/app/(tabs)/cauta.tsx` | Săgeata închide rezultatul, iar din pagina goală te duce la Acum. |
| `app/src/app/(tabs)/comenzi.tsx` | Săgeata te duce la Hartă (înlocuiește pastila „Hartă”). |
| `app/public/index.html` | `interactive-widget=resizes-content`: pe Android tastatura micșorează pagina, deci câmpul de scris (chat, nume, căutare) și butoanele rămân deasupra tastaturii. |
| `app/public/manifest.json`, `app/public/icon.png` | Pusă pe ecranul principal („Adaugă la ecranul principal”), aplicația se deschide fără bara browserului, ca o aplicație adevărată. |

## Linkuri noi, fără „luca” (12.12 la ~20:00)

| Ce | Link |
|---|---|
| Aplicația | https://zerocoada-festival.vercel.app |
| Harta | https://zerocoada-harta.vercel.app |

Verificat live (390×844): taxi spre Constanța și Vama Veche, săgeata pe Caută și pe Comandă, hartă → Bar 1 → Comandă → înapoi. Consola nu dă erori. Linkurile `zerocoada-luca*` merg în continuare, dar le dăm pe cele de mai sus.

## `da75c2c`, 12.12 la ~20:15: fără punctul de lângă oră

| Fișier | Ce s-a modificat |
|---|---|
| `app/src/components/v4/MapTopBar.tsx` | Am scos punctul verde care clipea lângă ora festivalului de pe Hartă. |
| `app/src/components/v4/TopBar.tsx` | Am scos punctul verde de lângă oră și de pe celelalte ecrane. |

Republicat pe https://zerocoada-festival.vercel.app.

## `4835421`, 12.12 la ~20:50: simulatorul rulează pe GitHub

| Fișier | Ce s-a modificat |
|---|---|
| `.github/workflows/simulator.yml` | Simulatorul pornește din GitHub → Actions → „Simulator” → Run workflow și merge până la 6 ore, fără niciun laptop pornit. O pornire nouă o oprește pe cea veche. Se oprește cu Cancel run. Cheile Supabase sunt puse ca secrete în repo, nu în cod. |

Important: nu porniți `npm run dev` în `sim/` cât timp merge pe GitHub (două simulatoare pe aceeași bază = cozi haotice).
