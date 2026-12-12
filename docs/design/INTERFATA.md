# Interfața aplicației v6 (12 dec, 17:30) — pentru Radu

> **13 dec, noaptea (v7.3, Andrei): verdele aprins și mișcarea ca în iOS.** Morph (ca Liquid Glass din iOS 26, WWDC25 „Meet Liquid Glass”: „the bubble simply pops open… right where you just tapped”): meniurile (SOS, prieteni) se deschid lângă butonul apăsat, foile (chat, rezervare) unde stau. Forma foii crește din dreptunghiul și colțurile butonului (clip-path, arc response 0,42 / damping 0,9) și dezvăluie conținutul care e deja la locul lui; bula sare puțin (0,92 → 1, arc 0,5 / 0,68). Conținutul nu se micșorează la mărimea butonului. La închidere forma se strânge în buton fără sărire și se topește în el; foaia se ascunde înainte să se scoată animația (fără clipire). Fișa locului de pe hartă urcă de jos, ca în Apple Maps. Cod: `useZoom` / `ZoomModal` din `motion.tsx` (Web Animations). Nimic nu mai e umplut cu verde și halou e abia vizibil: verdele aprins e o tastă de sticlă verde cu volum (mai luminoasă sus, adâncă jos, muchie de lumină, umbră neagră dedesubt), text / iconiță `#00E05A`: `LIT` + `LitFill` din `app/src/components/v4/Lit.tsx` (aceleași valori în CSS-ul hărții și al panoului). Conținutul care se schimbă se transformă: `Morph` (înălțimea cutiei cu arc) + `Appear` (conținutul nou apare) din `motion.tsx`; banda de traseu și mesajul ies animat (`useExit`); ecranele trec prin cross-fade; capsula de taburi coboară când se deschide fișa de pe hartă și urcă la loc. Toate apăsările scad la 0,96. Mișcarea folosește arcurile din `app/src/lib/motion.tsx` (din SwiftUI: response / dampingFraction): foile se deschid din punctul atins (chat, SOS) și se strâng înapoi în el; foile lipite de jos (prieteni, rezervare) urcă cu arc; închiderile nu sar; pastila tabului activ alunecă; apăsarea coboară în 120 ms și revine cu arc. Pe web arcul e `linear()` eșantionat din același arc. „Reducere mișcare” = treceri scurte, fără zoom. Fără steluțe „AI” (✦) lângă texte.

> **13 dec, noaptea (v7, Andrei): stil Control Center din iOS.** Litere: Inter (aplicația, `@expo-google-fonts/inter`, 400/500/600/700) și SF Pro pe dispozitivele Apple, Inter în rest (hartă, panou: `-apple-system, … 'Inter'`). Bricolage și DM Sans nu se mai folosesc. Titluri 700 cu `letterSpacing` ≈ -0,025 × mărimea; etichete și butoane 600. Cardurile sunt platouri (`glass` rgba(38,40,38,0.5), blur 60, margine 8%); foile (chat, prieteni, rezervare) au fundal `#1A1C1A` și rânduri `#262826` fără margini. Verdele `#00E05A` = starea „aprins” ca în Control Center: butonul principal, tabul activ (pastilă luminoasă + iconiță și etichetă verzi), cercul unei dale când coada e mică (galben / roșu când e mare), simulatorul pornit în panou. Segmentele alese sunt gri (alb 24%), nu verzi și nu albe. Pe „Acum”: modulul „Now Playing” pentru concert, sliderul pentru cât de plin e festivalul, grila 2×2 de dale. Etichete cu litere mici („min”, „Sfat pentru acum”), ora ca ceas (6:26:00). Apăsările se arcuiesc (CSS global în `_layout.tsx`).

> **13 dec, noaptea (v6.1, Andrei): verdele, folosit cu măsură.** Verdele rămâne `#00E05A` (aceeași nuanță vie), dar apare DOAR pe acțiuni (butonul principal, butonul de chat, tabul activ, săgeata de trimis) și pe starea cozilor (ok / mid / bad). Rândul al doilea din titluri și „/” din rândul de date sunt gri (`text2` / `text3`), iconițele din carduri și pastile sunt albe. Cardul ales / primul rezultat are marginea `edgeStrong` (alb 34%), fără fundal verde. Selecția (segmente, taburi din panou, scenariul activ) = pastilă albă cu text negru. **Fără puncte care clipesc și fără animații în buclă** (nici „live”, nici ping pe hartă, nici granulație care se mișcă). Cardurile din cardurile de sticlă nu au margine proprie, doar un fundal alb 6%.

Prototipul complet: `docs/design/app.html`. Îl deschizi așa: `cd docs/design && python3 -m http.server 4310`, apoi http://localhost:4310/app.html. Merge cu datele reale: `/api/fastest`, `/api/chat`, `/api/go`, Supabase (`sim_state`, `lineup`, `transport`, `menu_items`) și harta lui Andrei în iframe.

Energie de festival, identitate proprie: **negru, alb și verde de semafor** (`#00E05A`). Pozele de fundal sunt alb-negru cu granulație; verdele apare doar în interfață (butoane, rândul al doilea din titlu, tabul activ). Font Bricolage Grotesque (titluri) + DM Sans (text). Fără siglă sus. **Nu folosim culorile, triunghiul, fontul sau numele niciunui festival real** (regula concursului).

## Ce trebuie să faci identic

1. **Fundalul** fiecărui ecran (în afară de Hartă) e o poză din `docs/design/img/` afișată **alb-negru** (în RN: `tintColor` nu merge pe poze, deci exportă-le o dată gri cu `ffmpeg -i x.jpg -vf hue=s=0,eq=contrast=1.15:brightness=-0.06 x-bw.jpg`). Peste ea, un gradient de la transparent sus la `#050605` pe la 60–75% din înălțime.
   - Intrare + Comenzi: `crowd-confetti.jpg`; Caută: `crowd-hands.jpg`; Întreabă + Acasă: `crowd-stage.jpg`.
   - Le copiezi în `app/assets/images/`. Sunt poze Unsplash, gratuite.
2. **Sus** nu e nici bară, nici cerc cu siglă. În stânga: **ora festivalului ca text simplu** (Bricolage 800, 30, cifre tabulare, umbră ușoară) fără punct în fața ei, FĂRĂ bulă/pastilă în jur. În dreapta, unde e nevoie, un buton rotund de sticlă (căutare).
3. **Eroul** fiecărui ecran: rândul de date (DM Sans 700, 13, majuscule, părțile despărțite de „/” gri), apoi titlul Bricolage 800 pe două rânduri, al doilea rând gri (`text2`). Exemplu: „Ce vrei / **mai repede?**”.
4. **Bara de taburi**: sticlă transparentă pe toată lățimea (stânga/dreapta 12, jos 16, înălțime 64; gradient alb 10% → 2%, `BlurView intensity≈30 tint="systemUltraThinMaterialDark"`, margine albă 16%, reflex alb 35% sus). **Doar iconițe** (23), fără etichete, distribuite egal, cu 74 liberi în dreapta; tabul activ = iconița verde + un punct verde de 4 sub ea. Butonul rotund de chat (60, verde plin) stă PESTE capătul din dreapta al barei (dreapta 16, jos 18).
5. **Comenzi** (fără comandă activă): titlu „Comenzi” + rândul mic „PLĂTEȘTI AICI / RIDICI CU CODUL”, apoi categorii pe un rând (activa = pastilă albă cu text negru), apoi localurile ca rânduri de sticlă ordonate după `/api/fastest`: minutele mari (Bricolage 800, 34) colorate după coadă (ok/mid/bad), numele, „coadă X min · la Y min de mers”, săgeată. Apăsat = meniul localului (cu produsul deja pus, dacă ai ales o categorie).

## Culori (`app/src/theme.ts`)

```ts
export const colors = {
  ink: '#050605',                             // fundalul, aproape negru
  accent: '#00E05A', onAccent: '#001A0A',     // verdele (doar acțiuni și starea cozilor) și textul închis de pe el
  text: '#F6F7F4', text2: 'rgba(246,247,244,0.64)', text3: 'rgba(246,247,244,0.40)',
  glass: 'rgba(18,20,18,0.50)', glassEdge: 'rgba(255,255,255,0.12)',
  soft: '#FFFFFF', softBg: 'rgba(255,255,255,0.06)', softEdge: 'rgba(255,255,255,0.16)', // numărători, cameră live
  edgeStrong: 'rgba(255,255,255,0.34)',     // marginea cardului ales / primul rezultat
  ok: '#00E05A', mid: '#F2D16B', bad: '#FF7A6E', me: '#3DA9FF', // cozile
} as const;
```

## Litere

`npx expo install @expo-google-fonts/bricolage-grotesque @expo-google-fonts/dm-sans` (Anton și Space Grotesk nu mai sunt folosite).

- **Bricolage Grotesque 800**: titluri, nume de locuri, toate cifrele mari. Litere mari și mici (fără majuscule peste tot), `letterSpacing` strâns: -0,045 × mărimea la titluri, -0,06 × mărimea la cifrele mari.
- **DM Sans**: restul. Butoanele în 700, cu litere mari și mici. Majuscule mici (12–13, 700) doar în rândul de date de sus și la etichetele DRUM / COADĂ / PREP.

| Ce | Font | Mărime |
|---|---|---|
| titlul ecranului | Bricolage 800 | 50 (60 pe Intrare), al doilea rând în verde |
| minutele pe cardul de rezultat | Bricolage 800 | 88 (56 în chat), primul card verde |
| codul comenzii / ora transportului | Bricolage 800 | 96 |
| numele locului pe card | Bricolage 800 | 26 |
| butoane | DM Sans 700 | 16, înălțime 54 |
| text normal | DM Sans 400/500 | 15–16 |

## Bucăți

- **Sticla**: `expo-blur` (`npx expo install expo-blur`) → `<BlurView intensity={50} tint="dark">` cu `backgroundColor: colors.glass`, `borderWidth: 1`, `borderColor: colors.glassEdge`. Pe Android e destul de bun și fără blur, pentru că fundalul semi-transparent rămâne.
- **Buton principal**: pastilă `accent`, text `onAccent`, umbră neagră discretă (fără strălucire colorată). **Secundar**: sticlă cu margine.
- **Pastila cu numărătoare**: `softBg` + margine `softEdge`, text `soft`. Stânga: iconiță + text cu majuscule („LUMEN DRIVE URCĂ ÎN”, „ULTIMA PLECARE ÎN”). Dreapta: cifre Bricolage 800, 22 cu H/M/S mici. Se actualizează în fiecare secundă, din ora festivalului (`sim_state.sim_time`).
- **Card de rezultat**: sticlă, colțuri 28. Primul card are marginea verde, simbolul + „CEL MAI RAPID” și butonul verde. Sus: numele (Bricolage) și prețul. Pe mijloc: minutele uriașe în stânga, în dreapta 3 coloane DRUM / COADĂ / PREP. Sub ele, bara de timp (lățimile = minutele: drum alb, coadă în culoarea cozii, prep gri). Jos: „Du-mă acolo” + buton cu pungă (doar la baruri și mâncare). Când camera vede coada: pastilă verde mică cu un punct care clipește, „CAMERĂ LIVE · 95–130 OAMENI LA COADĂ”.
- **Biletul** (comandă / transport): verde plin, colțuri 30, două semicercuri decupate pe margini și o linie punctată, cod uriaș în Bricolage.

## Ecranele

| Tab | Conținut |
|---|---|
| **Intrare** | poză cu confetti, „10–11 IULIE / COSTINEȘTI”, „Iei ce vrei. / **Fără coadă.**”, câmp de sticlă, „Intră în festival”. |
| **Hartă** | WebView cu harta pe tot ecranul, bara de sus (căutare + ceas). Jos, o foaie de sticlă „Cel mai rapid / **lângă tine**” cu 3 pătrate (Bere, Toaletă, Apă gratuită: minute în Bricolage + numele locului) și pastila verde cu concertul. La „Du-mă acolo” foaia coboară și sus apare banda de sticlă cu locul și minutele în verde, plus X (`clearRoute`). |
| **Caută** | „Ce vrei / **mai repede?**”, câmp de sticlă, apoi DE BĂUT (4 pe rând), DE MÂNCARE (6), LOCURI (3): pătrate de sticlă cu iconițe verde. Rezultate: „‹ Altceva”, numele produsului mare și 3 carduri. |
| **Întreabă** | „Zi ce vrei. / **Îți zic unde.**”, 3 sugestii ca pastile de sticlă. Bulele omului sunt verde, ale AI-ului de sticlă. Jos: chips de sticlă și câmpul de sticlă cu buton rotund verde. |
| **Comenzi** | Gol: „Comanzi aici. / **Ridici direct.**”. Meniul unui loc: listă de sticlă cu − 1 +, iar jos bara de sticlă cu totalul în Bricolage + „Plătește”. După plată: „Se face. / **Tu nu stai.**” și biletul cu codul și pașii TRIMISĂ / SE PREPARĂ / GATA. |
| **Acasă** | „Pleci acasă / **la timp.**”, segmentele de destinație (activ = verde), pastila verde „ULTIMA PLECARE ÎN”, biletul rezervat, apoi lista de plecări: ora în Bricolage, bara de ocupare, „Rezervă”. Cea mai goală plecare primește „RECOMANDAT”. |

## Mișcare

- Eroul intră o dată, de jos (16 px, 0,7 s). Cardurile apar unul după altul, la 80 ms distanță.
- La apăsare, butonul se micșorează la 0,96 cu un spring.
- Tabul activ se lățește cu spring.
- Granulația fundalului „fierbe” (4 pași pe secundă). În RN poți lăsa doar granulația din poză, fără animație.

## Pentru Andrei (harta)

Pe Vercel harta zice „Lipsește map/.env: VITE_SUPABASE_URL și VITE_SUPABASE_ANON_KEY”, deci cozile de pe hartă sunt inventate. Pune variabilele în proiectul Vercel `zerocoada-map` și refă deploy-ul. Aplicația are acum accentul verde `#C9BBFF`, iar culorile pentru cozi sunt `#7EE8B5` / `#F5D27A` / `#F59AB0`. Ca harta să se potrivească, schimbă lime-ul de pe etichetele scenelor și culorile cozilor cu acestea.

## Chat v6 (12 dec, 18:00)
Foaie fără poză, fond `#0B0C0B`. Sus: mâner, la mijloc „Asistent” (16, 700) și sub el un punct verde + „răspunde din cozile de acum” (12, text2), în dreapta un X gri rotund de 32. Gol: NU titlu mare, NU sugestii scrise. Un mesaj al asistentului („Salut, {nume}. Uite ce e cel mai aproape acum. Sau scrie-mi orice.”) și sub el o listă de sticlă cu 3 rânduri calculate live din `/api/fastest` (Bere, Toaletă, Mâncare): minutele mari colorate după coadă, numele locului, „coadă X min”. Apăsat = trimite întrebarea în chat. Fără pastilele de sub listă. Câmpul ca în Messages: înălțime 50, fond `#161816`, butonul verde de trimis apare doar când ai scris ceva.
