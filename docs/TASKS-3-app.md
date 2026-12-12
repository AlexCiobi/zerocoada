# Radu (@R4du7): aplicația pe telefon și ecranul barmanilor (`app/`, fără `app/src/chat/`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.

**10:00-12:00 Scheletul (varianta falsă)**
- [ ] Creezi aplicația Expo cu expo-router și TypeScript și taburile: Hartă, Caută, Chat, Comenzi, Transport. Dacă unealta refuză folderul `app/` pentru că nu e gol, creezi proiectul în `app-tmp` și muți fișierele în `app/`. O urci repede, pentru că Alexandru așteaptă proiectul ca să adauge `src/chat/`. Gata când pornește în Expo Go și în browser.
- [ ] Faci ecranul de intrare: omul scrie numele, aplicația creează `user_id`, îl salvează pe telefon și scrie rândul în `users`. Gata când rândul apare în Supabase.
- [ ] Faci `src/lib/supabase.ts`, `src/lib/api.ts` (funcțiile `fastest`, `go` și `report`, care cheamă `EXPO_PUBLIC_API_URL`) și `src/lib/clock.ts` (ora din `sim_state.sim_time`, citită live). Cheile stau în `app/.env`, cu prefixul `EXPO_PUBLIC_`. Gata când `fastest` întoarce date false pe ecran.
- [ ] Afișezi în tabul Chat componenta `ChatScreen` a lui Alexandru și îi dai `userId`, `position`, `apiUrl` și `onShowOnMap` (secțiunea 8 din contract). Tu ești singurul care modifică `app/package.json`. Gata când tabul se deschide.

**12:00-16:00 Harta și căutarea (P0)**
- [ ] Faci componenta `MapView`: WebView pe telefon și iframe pe web, cu `MAP_URL?mode=user`, plus funcția `sendToMap(type, payload)` și ascultarea mesajelor din secțiunea 6 a contractului. După `ready`, dacă ai o poziție salvată, o trimiți cu `setPosition`. Gata când `placeClicked` ajunge în aplicație pe telefon și pe web.
- [ ] Ții poziția într-un singur loc (context): o actualizezi din `positionChanged` și o scrii în `users` cel mult o dată la 10 secunde. Gata când poziția din bază se schimbă.
- [ ] Faci tabul Caută: grilă de butoane (Cola, Fanta, Bere, Apă, Pizza, Burger, Shaorma, Toaletă, Apă gratuită, Încărcare brățară) și lista cu 3 rezultate, fiecare cu „3 min drum + 2 min coadă + 1 min preparare = 6 min” și preț. Butoanele de produs trimit `products: ["cola"]`, iar cele de loc trimit `place_type` (`wc`, `water`, `topup`). Gata când rezultatele vin din `/api/fastest`.
- [ ] Faci butonul „Pornește”: cheamă `/api/go` cu `eta` = ora festivalului + `walk_min`, trimite `showRoute` hărții și trece pe tabul Hartă. Aceeași funcție o dai chatului ca `onShowOnMap`. Pe tabul Hartă apare butonul „Am ajuns”, care trimite `clearRoute`. Gata când traseul apare pe hartă și dispare la „Am ajuns”.
- [ ] Răspunzi la `placeAction` de la hartă: la `go` chemi `/api/fastest` cu `place_id` și pornești traseul, la `order` deschizi coșul pentru acel loc, la `report` deschizi alegerea tipului de problemă. Până sunt gata comenzile și raportarea, `order` și `report` arată „în curând”. Gata când „Du-mă aici” din fișa hărții desenează traseul.
- [ ] Publici versiunea web: `npx expo export -p web`, apoi `npx vercel deploy dist --prod`, cu numele de proiect `zerocoada-app`. Adaugi regula de rescriere către `index.html`, ca linkurile directe (de exemplu `/bar/bar-1`) să se deschidă. Gata când `https://zerocoada-app.vercel.app` se deschide pe orice telefon.

**16:00-20:30 Comenzi, transport, restul (P1)**
- [ ] Faci comanda înainte: ecranul de coș se deschide din `placeAction` cu `order`. Alegi produse din `menu_items` ale locului, vezi totalul, apeși „Comandă”. Aplicația scrie în `orders` un cod de 4 caractere și `pickup_at` = ora festivalului + cea mai lungă preparare din coș + 2 minute pentru fiecare comandă `new` a aceluiași bar. Gata când rândul apare în bază.
- [ ] Faci tabul Comenzi: comenzile mele, starea lor live și codul QR. Când starea devine `ready`, apare banda „Comanda ta e gata la Bar 3”. Gata când banda apare în sub 2 secunde.
- [ ] Faci ecranul barmanilor la ruta `/bar/[id]` (web): comenzile noi ale barului, butonul „Gata” (pune `status = ready`), butonul „Predat” (pune `status = picked`) și lista produselor cu comutator „s-a terminat” (pune `in_stock = false`). Gata când tot circuitul merge între două dispozitive.
- [ ] Faci tabul Transport: alegi destinația (`gara`, `constanta`, `mangalia`, `bucuresti`), vezi plecările cu ora, bara „cât de plin” (`expected_load` față de `capacity`, citite live) și recomandarea (prima plecare cu `expected_load` sub capacitate). Minutele de mers până la locul de plecare le iei din `/api/fastest` cu `place_id` = `from_place_id`. Butonul „arată pe hartă” trimite `focusPlace`. Gata când lista vine din `transport`.
- [ ] Faci rezervarea locului: alegi o plecare, aplicația scrie în `transport_bookings` (cu `slot_at` = `departs_at`), crește `booked` cu 1 și arată codul QR. Dacă `booked` a ajuns la `capacity`, butonul e oprit. Gata când `booked` crește în bază.
- [ ] Afișezi mesajele organizatorului (`messages`, live) ca bandă sus în aplicație. Arăți un mesaj dacă `zone` e gol sau e zona locului cel mai apropiat de om. Gata când un mesaj trimis din panou apare pe telefon.
- [ ] Faci raportarea: alegerea se deschide din `placeAction` cu `report`, are 4 variante dintr-o atingere și cheamă `/api/report` (nu scrie direct în `reports`). Faci și butonul SOS: scrie în `sos` cu poziția și pornește traseul spre punctul medical (`/api/fastest` cu `place_type` = `medical`). Gata când rândurile apar în bază.
- [ ] Pui pe tabul Hartă butoane de filtru (Băutură, Mâncare, Toalete, Apă), care trimit `setFilter`. Gata când harta arată doar tipul ales.

**P2:** alerte „anunță-mă când”, ultimele date salvate cu AsyncStorage și eticheta „date de acum X minute”, taxi împărțit.

## NOU 12 dec seara: prima pagină „Acum” + chat în buton rotund (decizia lui Alexandru)
Model de copiat: `docs/design/app.html` (secțiunea `#acum`, `#fab`, `#chat` ca foaie). Pornești cu `python3 -m http.server 4310` din `docs/design`.
- [ ] Taburi: **Acum · Hartă · Comenzi · Plecare**. Scoți tabul Chat și tabul Caută. Aplicația pornește pe **Acum**, nu pe hartă.
- [ ] Tabul Acum citește `GET {API}/api/acasa?lng=&lat=` (tip `AcasaResponse` din shared/types.ts), reîncărcat la 20 s:
  artistul de acum + bara setului + cine urmează; căsuța de căutare; sfatul (`tip`); „Festivalul acum” (`pulse`, egalizator); 4 plăci „Cel mai rapid acum” (`quick`, apăsat = `startRoute(option)`); ultima navetă (`last_ride`).
- [ ] Căsuța de căutare: trimite întrebarea la `POST /api/chat` cu un singur mesaj, arată `reply` + primele 2 fișe sub ea și butonul „Continuă în chat”, care deschide chatul cu aceeași conversație.
- [ ] Butonul rotund de chat, dreapta jos, pe toate ecranele (62 px, accent). Pe hartă stă deasupra panoului de jos. Apăsat = foaie de jos (sus la 58 px, colțuri 34 px) cu `ChatScreen` înăuntru, închisă cu săgeata sau tap pe fundal.
- [ ] „Caută” (grila cu produse) rămâne ca pagină deschisă din butonul „Toate produsele și locurile” de pe Acum.
- [ ] Istoricul trimis la /api/chat include `cards` la mesajele asistentului (ChatScreen o face deja).
