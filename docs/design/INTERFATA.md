# Interfața aplicației v4 (12 dec) — pentru Radu

Prototipul complet: `docs/design/app.html`. Îl deschizi așa: `cd docs/design && python3 -m http.server 4310`, apoi http://localhost:4310/app.html. Merge cu datele reale: `/api/fastest`, `/api/chat`, `/api/go`, Supabase (`sim_state`, `lineup`, `transport`, `menu_items`) și harta lui Andrei în iframe.

Energie de site de festival, dar cu identitatea noastră și o paletă asortată, care nu țipă: noapte indigo, accent lila `#C9BBFF`, cozi în verde, galben și roz pastelate. Font Bricolage Grotesque (titluri) + DM Sans (text). Sus nu scriem numele aplicației, apare doar simbolul (o coadă de puncte care se micșorează și o săgeată, `#mark` în `app.html`), într-un cerc lila. **Nu folosim culorile, triunghiul, fontul sau numele niciunui festival real** (regula concursului).

## Ce trebuie să faci identic

1. **Fundalul** fiecărui ecran (în afară de Hartă) e o poză din `docs/design/img/`, deja virată în indigo/violet și cu granulație. Peste ea, un gradient de la transparent sus la `#08071A` pe la 60–75% din înălțime, ca textul să se citească.
   - Intrare + Comenzi: `crowd-confetti.jpg`; Caută: `crowd-hands.jpg`; Întreabă + Acasă: `crowd-stage.jpg`.
   - Le copiezi în `app/assets/images/`. Sunt poze Unsplash, gratuite.
2. **Sus** pe fiecare ecran nu e o bară, ci butoane care plutesc (sus 50, lateral 12, înălțime 48): în stânga simbolul într-un cerc lila, în dreapta un buton rotund de sticlă și/sau pastila lila (ceasul festivalului cu un punct care clipește, sau „Comenzi”).
3. **Eroul** fiecărui ecran: rândul de date (DM Sans 700, 13, majuscule, părțile despărțite de „/” lila), apoi titlul Bricolage 800 pe două rânduri, al doilea rând lila. Exemplu: „Ce vrei / **mai repede?**”.
4. **Bara de taburi**: capsulă de sticlă jos (12 lateral, 22 de jos, înălțime 66). Tabul activ e o pastilă lila mai lată, cu iconiță și etichetă. Celelalte taburi au doar iconița.

## Culori (`app/src/theme.ts`)

```ts
export const colors = {
  ink: '#08071A',                             // fundalul, noapte indigo
  accent: '#C9BBFF', onAccent: '#140F33',     // lila și textul închis de pe el
  text: '#F4F2FF', text2: 'rgba(232,228,255,0.66)', text3: 'rgba(232,228,255,0.42)',
  glass: 'rgba(16,13,42,0.56)', glassEdge: 'rgba(200,190,255,0.15)',
  soft: '#E4DCFF', softBg: 'rgba(201,187,255,0.10)', softEdge: 'rgba(201,187,255,0.30)', // numărători, cameră live
  ok: '#7EE8B5', mid: '#F5D27A', bad: '#F59AB0', me: '#3DA9FF', // cozile
} as const;
```

## Litere

`npx expo install @expo-google-fonts/bricolage-grotesque @expo-google-fonts/dm-sans` (Anton și Space Grotesk nu mai sunt folosite).

- **Bricolage Grotesque 800**: titluri, nume de locuri, toate cifrele mari. Litere mari și mici (fără majuscule peste tot), `letterSpacing` strâns: -0,045 × mărimea la titluri, -0,06 × mărimea la cifrele mari.
- **DM Sans**: restul. Butoanele în 700, cu litere mari și mici. Majuscule mici (12–13, 700) doar în rândul de date de sus și la etichetele DRUM / COADĂ / PREP.

| Ce | Font | Mărime |
|---|---|---|
| titlul ecranului | Bricolage 800 | 50 (60 pe Intrare), al doilea rând în lila |
| minutele pe cardul de rezultat | Bricolage 800 | 88 (56 în chat), primul card lila |
| codul comenzii / ora transportului | Bricolage 800 | 96 |
| numele locului pe card | Bricolage 800 | 26 |
| butoane | DM Sans 700 | 16, înălțime 54 |
| text normal | DM Sans 400/500 | 15–16 |

## Bucăți

- **Sticla**: `expo-blur` (`npx expo install expo-blur`) → `<BlurView intensity={50} tint="dark">` cu `backgroundColor: colors.glass`, `borderWidth: 1`, `borderColor: colors.glassEdge`. Pe Android e destul de bun și fără blur, pentru că fundalul semi-transparent rămâne.
- **Buton principal**: pastilă `accent`, text `onAccent`, umbră neagră discretă (fără strălucire colorată). **Secundar**: sticlă cu margine.
- **Pastila cu numărătoare**: `softBg` + margine `softEdge`, text `soft`. Stânga: iconiță + text cu majuscule („LUMEN DRIVE URCĂ ÎN”, „ULTIMA PLECARE ÎN”). Dreapta: cifre Bricolage 800, 22 cu H/M/S mici. Se actualizează în fiecare secundă, din ora festivalului (`sim_state.sim_time`).
- **Card de rezultat**: sticlă, colțuri 28. Primul card are marginea lila, simbolul + „CEL MAI RAPID” și butonul lila. Sus: numele (Bricolage) și prețul. Pe mijloc: minutele uriașe în stânga, în dreapta 3 coloane DRUM / COADĂ / PREP. Sub ele, bara de timp (lățimile = minutele: drum alb, coadă în culoarea cozii, prep gri). Jos: „Du-mă acolo” + buton cu pungă (doar la baruri și mâncare). Când camera vede coada: pastilă lila mică cu un punct care clipește, „CAMERĂ LIVE · 95–130 OAMENI LA COADĂ”.
- **Biletul** (comandă / transport): lila plin, colțuri 30, două semicercuri decupate pe margini și o linie punctată, cod uriaș în Bricolage.

## Ecranele

| Tab | Conținut |
|---|---|
| **Intrare** | poză cu confetti, „10–11 IULIE / COSTINEȘTI”, „Iei ce vrei. / **Fără coadă.**”, câmp de sticlă, „Intră în festival”. |
| **Hartă** | WebView cu harta pe tot ecranul, bara de sus (căutare + ceas). Jos, o foaie de sticlă „Cel mai rapid / **lângă tine**” cu 3 pătrate (Bere, Toaletă, Apă gratuită: minute în Bricolage + numele locului) și pastila lila cu concertul. La „Du-mă acolo” foaia coboară și sus apare banda de sticlă cu locul și minutele în lila, plus X (`clearRoute`). |
| **Caută** | „Ce vrei / **mai repede?**”, câmp de sticlă, apoi DE BĂUT (4 pe rând), DE MÂNCARE (6), LOCURI (3): pătrate de sticlă cu iconițe verzi. Rezultate: „‹ Altceva”, numele produsului mare și 3 carduri. |
| **Întreabă** | „Zi ce vrei. / **Îți zic unde.**”, 3 sugestii ca pastile de sticlă. Bulele omului sunt lila, ale AI-ului de sticlă. Jos: chips de sticlă și câmpul de sticlă cu buton rotund lila. |
| **Comenzi** | Gol: „Comanzi aici. / **Ridici direct.**”. Meniul unui loc: listă de sticlă cu − 1 +, iar jos bara de sticlă cu totalul în Bricolage + „Plătește”. După plată: „Se face. / **Tu nu stai.**” și biletul cu codul și pașii TRIMISĂ / SE PREPARĂ / GATA. |
| **Acasă** | „Pleci acasă / **la timp.**”, segmentele de destinație (activ = lila), pastila lila „ULTIMA PLECARE ÎN”, biletul rezervat, apoi lista de plecări: ora în Bricolage, bara de ocupare, „Rezervă”. Cea mai goală plecare primește „RECOMANDAT”. |

## Mișcare

- Eroul intră o dată, de jos (16 px, 0,7 s). Cardurile apar unul după altul, la 80 ms distanță.
- La apăsare, butonul se micșorează la 0,96 cu un spring.
- Tabul activ se lățește cu spring.
- Granulația fundalului „fierbe” (4 pași pe secundă). În RN poți lăsa doar granulația din poză, fără animație.

## Pentru Andrei (harta)

Pe Vercel harta zice „Lipsește map/.env: VITE_SUPABASE_URL și VITE_SUPABASE_ANON_KEY”, deci cozile de pe hartă sunt inventate. Pune variabilele în proiectul Vercel `zerocoada-map` și refă deploy-ul. Aplicația are acum accentul lila `#C9BBFF`, iar culorile pentru cozi sunt `#7EE8B5` / `#F5D27A` / `#F59AB0`. Ca harta să se potrivească, schimbă lime-ul de pe etichetele scenelor și culorile cozilor cu acestea.
