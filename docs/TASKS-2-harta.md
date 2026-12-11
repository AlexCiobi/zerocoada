# Omul 2: harta 3D și calculul (`map/`, `engine/`, `shared/data/places.geojson`, `shared/data/paths.geojson`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.

**10:00-11:00 Locurile (toți așteaptă după tine)**
- [ ] Desenezi planul festivalului pe geojson.io, peste zona Costinești: 2 scene, 6 baruri, 4 locuri cu mâncare, 4 toalete, 3 puncte de apă, 2 puncte de încărcare a brățării, 3 porți, punctul medical, gara. Fiecare are `id` din secțiunea 2 a contractului, `type`, `name`, `zone`, `servers`, `service_sec`. Gata când `places.geojson` e pe `main` și Omul 4 îl poate încărca în bază.
- [ ] Desenezi aleile ca linii în `paths.geojson`, astfel încât orice loc să fie legat de rețea. Gata când fișierul e pe `main`.

**11:00-12:00 Varianta falsă**
- [ ] Creezi proiectul Vite + MapLibre în `map/` și îl publici pe Vercel. Pui `MAP_URL` în `.env.example`. Gata când linkul arată locurile ca puncte.
- [ ] Scrii `engine/index.ts` cu `fastest`, `route` și `walkMin` care întorc valori fixe, cu semnătura din secțiunea 4 a contractului. Gata când Alexandru îl poate importa.
- [ ] Scrii `send()` și ascultătorul de mesaje din secțiunea 6 a contractului și trimiți `ready`. Gata când `placeClicked` ajunge în consolă.

**12:00-16:00 Harta și calculul adevărat (P0)**
- [ ] Ridici locurile în 3D (strat `fill-extrusion` din poligoane mici în jurul fiecărui punct), înclini harta și pui etichete cu numele. Gata când harta arată în 3D și se rotește.
- [ ] Citești `queues` live din Supabase și colorezi fiecare loc după `wait_min` (verde, galben, roșu). Gata când culorile se schimbă singure când simulatorul scrie.
- [ ] Faci fișa locului la apăsare: nume, coada acum, coada peste 15 minute, meniul cu prețuri, produsele terminate tăiate. Gata când fișa arată date reale.
- [ ] Faci poziția omului: punct albastru, mutat cu degetul în modul simulat, și trimiți `positionChanged`. Gata când aplicația primește poziția nouă.
- [ ] Desenezi traseul primit prin `showRoute` și centrezi harta pe el. Gata când un traseu apare de la poziție la loc.
- [ ] Scrii calculul adevărat: Dijkstra pe `paths.geojson`, coada la sosire și rezervările, după secțiunea 4 a contractului. Scrii 5 teste simple cu `node --test`. Gata când barul apropiat cu coadă mare pierde în fața barului mai depărtat cu coadă mică.

**16:00-20:30 (P1)**
- [ ] Faci modul `?mode=admin`: fără poziție, cu stratul de aglomerație (hartă termică din `crowd`) și cu eticheta minutelor pe fiecare loc. Gata când panoul îl afișează în iframe.
- [ ] Faci `setFilter` (doar anumite tipuri de locuri) și `focusPlace`. Gata când butoanele din aplicație filtrează harta.
- [ ] Faci modul de navigare: traseul rămâne, apare timpul rămas, iar la schimbarea poziției traseul se scurtează. Gata când mersul cu degetul actualizează timpul.
- [ ] Marchezi locurile închise cu gri și porțile cu coada lor. Gata când „bar închis” din panou se vede pe hartă.
