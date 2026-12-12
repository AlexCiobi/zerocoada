# Andrei (@celtics-5): harta 3D și calculul (`map/`, `engine/`, `shared/data/places.geojson`, `shared/data/paths.json`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.

**10:00-11:00 Locurile (toți așteaptă după tine)**
- [ ] Desenezi planul festivalului pe geojson.io, peste zona Costinești: 2 scene, 6 baruri, 4 locuri cu mâncare, 4 toalete, 3 puncte de apă, 2 puncte de încărcare a brățării, 3 porți, punctul medical, gara. Fiecare are `id` și `zone` din secțiunea 2 a contractului, `type`, `name`, `servers` (câte case, cabine sau robinete are), `service_sec` (câte secunde durează un om) și `covered` (dacă e sub acoperiș, pentru scenariul cu ploaie). Gata când `places.geojson` e pe `main` și Luca îl poate încărca în bază.
- [ ] Desenezi aleile ca linii și le salvezi ca `paths.json` (GeoJSON cu extensia `.json`, pentru că `engine/` îl importă direct), astfel încât orice loc să fie legat de rețea. Gata când fișierul e pe `main`.

**11:00-12:00 Varianta falsă**
- [ ] Creezi proiectul Vite + MapLibre în `map/` (dacă întreabă de folderul care nu e gol, alegi să păstreze fișierele). Citești `places` din Supabase cu cheile `VITE_` din `map/.env`. Îl publici cu `npm run build`, apoi `npx vercel deploy dist --prod`, cu numele de proiect `zerocoada-map`. Dacă numele e luat, îi spui lui Alexandru. Gata când `https://zerocoada-map.vercel.app` arată locurile ca puncte.
- [ ] Scrii `engine/index.ts` cu `fastest`, `route` și `walkMin` care întorc valori fixe, cu semnătura din secțiunea 4 a contractului. Îl urci primul din acest bloc, pentru că îl așteaptă Alexandru și Luca. Gata când Alexandru îl poate importa.
- [ ] Scrii `send()` și ascultătorul de mesaje din secțiunea 6 a contractului. Trimiți `ready`, apoi imediat `positionChanged` cu poziția de pornire (la `gate-a`). Gata când `placeClicked` ajunge în consolă.

**12:00-16:00 Harta și calculul adevărat (P0)**
- [ ] Ridici locurile în 3D (strat `fill-extrusion` din poligoane mici în jurul fiecărui punct), înclini harta și pui etichete cu numele. Gata când harta arată în 3D și se rotește.
- [ ] Citești `queues` live din Supabase și colorezi fiecare loc după `wait_min` (verde, galben, roșu). Locurile fără rând în `queues` (scene, gară, punct medical) rămân neutre. Gata când culorile se schimbă singure când simulatorul scrie.
- [ ] Faci fișa locului la apăsare: nume, coada acum, coada peste 15 minute, meniul cu prețuri, produsele terminate tăiate (citești `menu_items` live). În modul `user` fișa are butoanele „Du-mă aici”, „Comandă” și „Raportează”, care doar trimit `placeAction` (secțiunea 6). Restul îl face aplicația lui Radu. În modul `admin` fișa nu are butoane. Gata când fișa arată date reale și butoanele trimit mesajul.
- [ ] Faci poziția omului: punct albastru, mutat cu degetul, și trimiți `positionChanged` la fiecare mutare. Când primești `setPosition`, muți punctul acolo. Gata când aplicația primește poziția nouă.
- [ ] Desenezi traseul primit prin `showRoute` și centrezi harta pe el. Gata când un traseu apare de la poziție la loc.
- [ ] Scrii calculul adevărat: Dijkstra pe `paths.json`, coada la sosire și rezervările, după secțiunea 4 a contractului, pentru toate cele 4 feluri de cerere (`products`, `category`, `place_type`, `place_id`). Scrii 5 teste simple și le rulezi cu `npx tsx --test`. Gata când barul apropiat cu coadă mare pierde în fața barului mai depărtat cu coadă mică.

**16:00-20:30 (P1)**
- [ ] Faci modul `?mode=admin`: fără poziție, cu stratul de aglomerație (hartă termică din `crowd`) și cu eticheta minutelor pe fiecare loc. Gata când panoul îl afișează în iframe.
- [ ] Faci `setFilter` (doar anumite tipuri de locuri) și `focusPlace`. Gata când butoanele din aplicație filtrează harta.
- [ ] Faci modul de navigare: traseul rămâne, apare timpul rămas, iar la schimbarea poziției traseul se scurtează. Gata când mersul cu degetul actualizează timpul.
- [ ] Citești `places` live și marchezi locurile închise (`open = false`) cu gri. Arăți porțile cu coada lor. Gata când „bar închis” din panou se vede pe hartă.
