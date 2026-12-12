# Interfața aplicației v2 (12 dec) — pentru Radu

Prototipul complet: `docs/design/app.html`. Îl deschizi așa: `cd docs/design && python3 -m http.server 4310`, apoi http://localhost:4310/app.html. Merge cu datele reale: `/api/fastest`, `/api/chat`, `/api/go`, Supabase (`sim_state`, `lineup`, `transport`, `menu_items`) și harta lui Andrei în iframe.

Stilul e luat de pe site-ul de festival (beach-please.ro): poză de mulțime virată în verde, cu granulație, titluri condensate mari cu majuscule, meniuri de sticlă, butoane-pastilă verzi și o pastilă roșie cu numărătoare inversă. Nu folosim logo-ul sau numele lor.

## Ce trebuie să faci identic

1. **Fundalul** fiecărui ecran (în afară de Hartă) e o poză din `docs/design/img/`, deja virată în verde și cu granulație. Peste ea, un gradient de la transparent sus la `#060D08` pe la 60–75% din înălțime, ca textul să se citească.
   - Intrare + Comenzi: `crowd-confetti.jpg`; Caută: `crowd-hands.jpg`; Întreabă + Acasă: `crowd-stage.jpg`.
   - Le copiezi în `app/assets/images/`. Sunt poze Unsplash, gratuite.
2. **Bara de sus** pe fiecare ecran: capsulă de sticlă (sus 50, lateral 12, înălțime 56): triunghi verde + „ZEROCOADĂ” în Anton. În dreapta, un buton rotund de sticlă și/sau pastila verde (ceasul festivalului cu un punct care clipește, sau „COMENZI”).
3. **Eroul** fiecărui ecran: rândul de date (Space Grotesk 700, 13, majuscule, cu triunghi verde între părți), apoi titlul Anton 58 cu majuscule pe două rânduri, al doilea rând verde. Exemplu: „CE VREI / **MAI REPEDE?**”.
4. **Bara de taburi**: capsulă de sticlă jos (12 lateral, 22 de jos, înălțime 66). Tabul activ e o pastilă verde mai lată, cu iconiță și eticheta scrisă cu majuscule. Celelalte taburi au doar iconița.

## Culori (`app/src/theme.ts`)

```ts
export const colors = {
  ink: '#060D08',                       // fundalul
  accent: '#4DF542', onAccent: '#04120A', // verdele și textul de pe el
  text: '#F2F6EF', text2: 'rgba(226,240,224,0.64)', text3: 'rgba(226,240,224,0.40)',
  glass: 'rgba(9,22,12,0.58)', glassEdge: 'rgba(190,255,180,0.12)',
  red: '#FF5B4D', redBg: 'rgba(255,80,64,0.12)', redEdge: 'rgba(255,110,96,0.38)',
  ok: '#4DF542', mid: '#FFC83D', bad: '#FF5B4D', me: '#3DA9FF',
} as const;
```

## Litere (le ai deja instalate)

- **Anton**: titluri, nume de locuri, toate cifrele mari (minute, cod comandă, ore). Mereu cu majuscule. `lineHeight` = 1.1 × mărimea, altfel diacriticele (Ă, Î) se lovesc de rândul de sus.
- **Space Grotesk**: restul. Butoanele și etichetele în 700, majuscule, `letterSpacing` 0.5.

| Ce | Font | Mărime |
|---|---|---|
| titlul ecranului | Anton | 58 (66 pe Intrare) |
| minutele pe cardul de rezultat | Anton | 84 (56 în chat), primul card verde |
| codul comenzii / ora transportului | Anton | 96 |
| numele locului pe card | Anton | 30 |
| drum / coadă / prep (cifre) | Anton | 24, coada colorată ok/mid/bad |
| butoane | Space Grotesk 700 majuscule | 15, înălțime 54 |
| text normal | Space Grotesk 400/500 | 15–16 |

## Bucăți

- **Sticla**: `expo-blur` (`npx expo install expo-blur`) → `<BlurView intensity={50} tint="dark">` cu `backgroundColor: colors.glass`, `borderWidth: 1`, `borderColor: colors.glassEdge`. Pe Android e destul de bun și fără blur, pentru că fundalul semi-transparent rămâne.
- **Buton principal**: pastilă `accent`, text `onAccent`, umbră verde (`shadowColor: '#4DF542', shadowOpacity: 0.3, shadowRadius: 13`). **Secundar**: sticlă cu margine.
- **Pastila roșie cu numărătoare**: `redBg` + margine `redEdge`, text `red`. Stânga: iconiță + text cu majuscule („LUMEN DRIVE URCĂ ÎN”, „ULTIMA PLECARE ÎN”). Dreapta: cifre Anton 24 cu H/M/S mici. Se actualizează în fiecare secundă, din ora festivalului (`sim_state.sim_time`).
- **Card de rezultat**: sticlă, colțuri 28. Primul card are marginea verde, „▼ CEL MAI RAPID” și butonul verde. Sus: numele (Anton) și prețul. Pe mijloc: minutele uriașe în stânga, în dreapta 3 coloane DRUM / COADĂ / PREP. Sub ele, bara de timp (lățimile = minutele: drum alb, coadă în culoarea cozii, prep gri). Jos: „DU-MĂ ACOLO” + buton cu pungă (doar la baruri și mâncare). Când camera vede coada: pastilă roșie mică cu un punct care clipește, „CAMERĂ LIVE · 95–130 OAMENI LA COADĂ”.
- **Biletul** (comandă / transport): verde plin, colțuri 30, două semicercuri decupate pe margini și o linie punctată, cod uriaș în Anton.

## Ecranele

| Tab | Conținut |
|---|---|
| **Intrare** | poză cu confetti, „10–11 IULIE ▼ COSTINEȘTI”, „IEI CE VREI. / **FĂRĂ COADĂ.**”, câmp de sticlă, „INTRĂ ÎN FESTIVAL”. |
| **Hartă** | WebView cu harta pe tot ecranul, bara de sus (căutare + ceas). Jos, o foaie de sticlă „CEL MAI RAPID / **LÂNGĂ TINE**” cu 3 pătrate (Bere, Toaletă, Apă gratuită: minute în Anton + numele locului) și pastila roșie cu concertul. La „Du-mă acolo” foaia coboară și sus apare banda de sticlă cu locul și minutele în verde, plus X (`clearRoute`). |
| **Caută** | „CE VREI / **MAI REPEDE?**”, câmp de sticlă, apoi DE BĂUT (4 pe rând), DE MÂNCARE (6), LOCURI (3): pătrate de sticlă cu iconițe verzi. Rezultate: „‹ ALTCEVA”, numele produsului mare și 3 carduri. |
| **Întreabă** | „ZI CE VREI. / **ÎȚI ZIC UNDE.**”, 3 sugestii ca pastile de sticlă. Bulele omului sunt verzi, ale AI-ului de sticlă. Jos: chips de sticlă și câmpul de sticlă cu buton rotund verde. |
| **Comenzi** | Gol: „COMANZI AICI. / **RIDICI DIRECT.**”. Meniul unui loc: listă de sticlă cu − 1 +, iar jos bara de sticlă cu totalul în Anton + „PLĂTEȘTE”. După plată: „SE FACE. / **TU NU STAI.**” și biletul cu codul și pașii TRIMISĂ / SE PREPARĂ / GATA. |
| **Acasă** | „PLECI ACASĂ / **LA TIMP.**”, segmentele de destinație (activ = verde), pastila roșie „ULTIMA PLECARE ÎN”, biletul rezervat, apoi lista de plecări: ora în Anton, bara de ocupare, „REZERVĂ”. Cea mai goală plecare primește „RECOMANDAT”. |

## Mișcare

- Eroul intră o dată, de jos (16 px, 0,7 s). Cardurile apar unul după altul, la 80 ms distanță.
- La apăsare, butonul se micșorează la 0,96 cu un spring.
- Tabul activ se lățește cu spring.
- Granulația fundalului „fierbe” (4 pași pe secundă). În RN poți lăsa doar granulația din poză, fără animație.

## Pentru Andrei (harta)

Pe Vercel harta zice „Lipsește map/.env: VITE_SUPABASE_URL și VITE_SUPABASE_ANON_KEY”, deci cozile de pe hartă sunt inventate. Pune variabilele în proiectul Vercel `zerocoada-map` și refă deploy-ul. Accentul aplicației e acum `#4DF542`. Dacă vrei să se potrivească, schimbă și lime-ul de pe etichetele scenelor.
