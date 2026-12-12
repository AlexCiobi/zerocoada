# Interfața aplicației (12 dec) — pentru Radu

Prototipul complet: `docs/design/app.html`. Îl deschizi în Safari (`cd docs/design && python3 -m http.server 4310`, apoi http://localhost:4310/app.html). Merge cu datele reale: `/api/fastest`, `/api/chat`, `/api/go`, Supabase (`sim_state`, `lineup`, `transport`, `menu_items`) și harta lui Andrei în iframe.

Copiezi ce vezi acolo. Valorile de mai jos sunt fixe.

## Ideea în 3 reguli

1. **Sticla doar pe ce plutește.** Bara de taburi, căutarea și foaia de jos peste hartă, banda de traseu, câmpul de chat, toast-ul. Cardurile și listele sunt pline (`s1`), fără sticlă, fără umbre, fără gradiente.
2. **Un singur accent:** lime `#D4FF3A`. Verde/galben/roșu doar pentru coadă. Nimic violet, nimic strălucitor.
3. **Cifra e vedeta.** Minutele în font rotunjit, mare. Restul textului mic și calm.

## Culori (`app/src/theme.ts`)

```ts
export const colors = {
  bg: '#0A0A0B', s1: '#141416', s2: '#1C1C1F', s3: '#26262A', line: '#27272A',
  text: '#FAFAFA', text2: '#A1A1AA', text3: '#71717A',
  accent: '#D4FF3A', onAccent: '#0A0A0B',
  ok: '#3DFFA2', mid: '#FFC83D', bad: '#FF4D4D', me: '#3DA9FF', hot: '#FF3D8B',
  glass: 'rgba(28,28,31,0.62)', glassEdge: 'rgba(255,255,255,0.10)',
} as const;
export const radius = { card: 24, tile: 20, sheet: 30, field: 14, pill: 999 } as const;
```

## Litere

- Fontul sistemului (SF Pro pe iPhone, Roboto pe Android): **nu mai încărcăm Anton / Space Grotesk**. În RN: nu pui `fontFamily`, doar `fontWeight`.
- Cifrele de minute, codul comenzii, orele de plecare: `fontFamily: Platform.select({ ios: 'ui-rounded', default: undefined })`, `fontWeight: '700'`, `fontVariant: ['tabular-nums']`.

| Ce | Mărime | Greutate | Altele |
|---|---|---|---|
| titlul mare al ecranului („Caută”) | 34 | 700 | letterSpacing -0.7 |
| minutele pe cardul de rezultat | 56 (36 în chat) | 700 rotunjit | letterSpacing -2, primul card = accent |
| codul comenzii / ora transportului | 72 | 800 rotunjit | pe fundal accent |
| numele locului | 19 | 600 | |
| text normal | 16 | 400 | |
| etichete („De băut”, „drum”) | 13 | 600 | `text2`, fără majuscule |

## Sticla în Expo

`npx expo install expo-blur` (tu, că e `package.json`-ul tău).

```tsx
<BlurView intensity={60} tint="dark" style={{ borderRadius: 999, overflow: 'hidden',
  borderWidth: 1, borderColor: colors.glassEdge, backgroundColor: colors.glass }}>
```
Pe Android blur-ul e slab: `backgroundColor: colors.glass` rămâne ca rezervă, deci arată tot bine.

## Ecranele

| Tab | Ce are | Date |
|---|---|---|
| **Hartă** | harta pe tot ecranul (WebView `?mode=user`), sus pastilă de sticlă „Ce vrei? Bere, toaletă…” (duce la Caută), jos foaie de sticlă „Cel mai rapid acum” cu 3 pătrate (Bere / Toaletă / Apă gratuită: minute + nume loc) și „cine cântă” cu egalizator. La traseu: foaia dispare, sus apare banda „Mergi spre Bar 6 · 4 min” cu X (`clearRoute`). | 3 × `/api/fastest`, `lineup`, `sim_state` |
| **Caută** | titlu mare, câmp, 3 grupuri: De băut (4 coloane), De mâncare (3 col., ultimul „Orice rapid” = `category: 'food'`), Locuri (3). Iconițe Ionicons în accent, fără emoji. | |
| **Rezultate** | „‹ Caută”, titlul produsului, 3 carduri. Card: nume + preț, eticheta, insigna cameră (punct roșu care clipește), **minutele mari**, **bara de timp** (lățimea = minute: drum alb, coadă în culoarea cozii, preparare gri), legenda sub ea, „Du-mă acolo” + buton pungă (doar bar/mâncare). Primul card: margine lime, „Cel mai rapid”, buton lime. La încărcare 3 schelete, plus stările gol și eroare. | `/api/fastest`, `/api/go` |
| **Întreabă** (chat) | titlu + ceas LIVE, linie sub antet. Fără mesaje: „Spune-mi ce vrei, îți spun unde.” + 4 sugestii ca rânduri despărțite de linii. Bulele: ale omului lime, ale AI-ului `s2`. Cardurile de loc în varianta mică. Jos: pastile de sticlă (Bere, Pizza, Toaletă, Gara, Cine cântă) și câmpul de sticlă cu butonul rotund lime. | `/api/chat` |
| **Comenzi** | gol: mesaj + „Caută ceva”. Meniul unui loc: listă cu − 1 + , jos bara de sticlă „17 lei · Comandă”. După plată: **biletul lime** cu codul (B-85), locul, „gata la 07:04”, 3 pași (Trimisă / Se prepară / Gata), apoi „Arată pe hartă” (`focusPlace`) și „Am ridicat-o”. | `menu_items` (comanda e încă locală în prototip, `orders` după contract) |
| **Acasă** (transport) | „Spre casă”, segmente Gara / Constanța / Mangalia / București, biletul lime cu ora („Fii la Poarta A la 02:50”), lista plecărilor: oră mare, mod, bară de ocupare, locuri libere, „Rezervă”. Cel mai gol = „Recomandat”, fundal lime 6%. | `transport` |
| **Intrare** | „Iei ce vrei. **Fără coadă.**”, două cifre din simulare (9,3 vs 29,6 min), câmp nume, „Intră”. | |

## Bara de taburi

Capsulă de sticlă care plutește: 12 de la margini, 22 de jos, înălțime 64. Tabul activ = pastilă `rgba(255,255,255,0.10)` + iconiță și text lime. Etichete 10/600. Taburi: Hartă, Caută, Întreabă, Comenzi, Acasă. În expo-router: `tabBarStyle: { position: 'absolute', ... }` + `tabBarBackground: () => <BlurView .../>`. Conținutul fiecărui ecran lasă 120 jos ca să nu intre sub bară.

## Mișcare

- Apăsare: `scale 0.97`, spring (Reanimated `withSpring`, damping 18).
- Cardurile intră de jos 14 px, unul după altul la 70 ms.
- Banda de traseu și toast-ul coboară de sus cu spring.
- Nimic nu se mișcă la scroll.

## Ce NU facem (asta ar arăta a „slop”)

Gradiente, strălucire în jurul butoanelor, text cu gradient, violet, emoji ca iconițe, umbre mari pe carduri, majuscule peste tot, sticlă pe carduri.

## Pentru Andrei (harta)

Pe Vercel harta zice „Lipsește map/.env: VITE_SUPABASE_URL și VITE_SUPABASE_ANON_KEY”: cozile de pe hartă sunt inventate. Pune cele două variabile în proiectul Vercel `zerocoada-map` și redeploy. Butoanele +/− din dreapta sus intră sub bara aplicației: în `mode=user` ar trebui ascunse (aplicația are deja pinch-zoom).
