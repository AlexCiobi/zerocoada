# Luca (@ionigerul): datele, simulatorul, panoul (`shared/data/`, `sim/`, `dashboard/`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.

**10:00-11:00 Datele demo**
- [x] Scrii `menu.json`: pentru fiecare bar și loc cu mâncare, produsele din secțiunea 2 a contractului cu preț, timp de preparare, vegan. Nu toate barurile au toate produsele. Gata când e pe `main`.
- [x] Scrii `lineup.json` (2 scene, seara 20:00-04:00, nume de artiști demo) și `transport.json` (trenuri, autobuze și navete între 03:00 și 07:00, cu capacitate). Fiecare rând e o plecare, cu destinația din contract (`gara`, `constanta`, `mangalia`, `bucuresti`). Navetele pleacă din 15 în 15 minute spre `gara`. Orele sunt în noaptea din secțiunea 1 a contractului. Gata când sunt pe `main`. Toate sunt marcate ca date demo.
- [x] Scrii `sim/seed.ts`, care golește toate tabelele și încarcă `places` (din `places.geojson` al lui Andrei, cu `open` = adevărat), `menu_items`, `lineup`, `transport` și rândul unic din `sim_state` (id 1, ora 20:00). Până urcă Andrei fișierul, pui 3 locuri de probă cu id-uri din contract. Gata când `npm run seed` umple baza.

**11:00-12:00 Varianta falsă**
- [x] Scrii `sim/fake.ts`, care la fiecare secundă pune valori la întâmplare în `queues` pentru toate locurile și avansează `sim_time`. Gata când harta lui Andrei își schimbă culorile.
- [x] Creezi panoul (Vite + React) cu iframe-ul hărții în modul admin și 4 cifre mari: coada medie, oamenii redirecționați și plecările în 30 de minute (din `sim_state`) și numărul de comenzi (din `orders`). Cheile stau în `dashboard/.env`, cu prefixul `VITE_`. Îl publici cu `npm run build`, apoi `npx vercel deploy dist --prod`, cu numele de proiect `zerocoada-panou`. Gata când `https://zerocoada-panou.vercel.app` arată harta și cifrele.

**12:00-16:00 Simulatorul adevărat (P0)**
- [x] Scrii clasa `World` (stare curată, fără bază de date): 3.000 de oameni cu poziție, sete, foame, nevoie de toaletă și scenă preferată. La fiecare minut nevoile cresc. Când una trece pragul, omul alege un loc, merge, stă la coadă, e servit. Gata când `world.step()` rulează 480 de minute fără erori.
- [x] Scrii coada fiecărui loc: `servers` oameni serviți în paralel, fiecare în `service_sec`. `wait_min = people × service_sec / servers / 60`. Gata când cozile cresc la pauzele dintre concerte.
- [x] Scrii cele două feluri de alegere: fără aplicație omul merge la cel mai apropiat loc. Cu aplicație, un procent `adoption` din oameni folosește `engine.fastest`. Îi dai ca `stare` lumea ta, cu oamenii aflați deja pe drum trecuți în `reservations`, altfel îi trimite pe toți în același loc. Numeri ca „redirecționat” fiecare om trimis în alt loc decât cel mai apropiat. Gata când coada medie scade vizibil la `adoption = 0,7`.
- [x] Scrii bucla principală: citește `sim_state` (pornit, mod, adoption, viteză, scenariu) și `places` (`open`, `servers`, schimbate din panou), rulează `step()` și scrie `queues` (cu `wait_min_15` și `trend`, doar pentru tipurile de loc din contract), `crowd` (grilă de celule) și, în `sim_state`, doar coloanele tale: `sim_time`, `avg_wait_min`, `redirected`, `leaving_30`. Când `reset_requested` e adevărat, repornești lumea de la 20:00 și îl pui înapoi pe fals. Gata când harta și aplicația arată cozi reale.
- [x] Scrii `compare`: rulezi două lumi cu aceeași sămânță, una fără aplicație și una cu `adoption` din `params`, și întorci cele două curbe. Asculți `sim_runs` și pui rezultatul în rând. Gata când un rând `pending` devine `done`.
- [x] Faci în panou graficul „fără aplicație vs cu aplicația” (recharts), cursorul `adoption`, butoanele pornit, oprit și mod, viteza (x60 și x300, ca să ajungi repede la ora plecărilor) și butonul „de la capăt” (pune `reset_requested`). Scrii în `sim_state` doar coloanele tale de comandă. Gata când graficul apare din `sim_runs`.

**16:00-20:30 Scenarii, alerte, transport (P1)**
- [x] Scrii scenariile ca modificări ale lumii: `rain` (oamenii merg spre locurile cu `covered` adevărat), `delay` (pauza se lungește cu 30 de minute, setea și foamea cresc), `bar_closed` (barul din `params.place_id` are `open = false`), `finale` (toți pleacă spre porți și gară în 45 de minute), `heat` (setea crește de două ori mai repede). Gata când fiecare schimbă vizibil cozile.
- [x] Scrii `forward`: copiezi lumea, aplici scenariul, rulezi 30 de minute fără să scrii în bază și întorci rezultatul din secțiunea 7 a contractului. Gata când panoul primește `before` și `after`.
- [x] Faci în panou butoanele „ce se întâmplă dacă”: creezi rândul în `sim_runs` (pentru `bar_closed` alegi barul și îl pui în `params`), aștepți rezultatul, chemi `/api/plan` cu scenariul și tot rezultatul și afișezi cifrele dinainte și de după, plus acțiunile. Gata când „Plouă” arată un plan în sub 5 secunde.
- [x] Simulezi plecarea: oamenii aleg un tren sau autobuz, iar tu scrii `transport.expected_load`. Rezervările din `transport_bookings` mută oameni pe tranșe. Gata când trenul de 04:30 apare plin.
- [ ] Faci în panou lista de alerte (`alerts`, live) cu butonul „trimite echipă” (pune `status = team_sent`). Deasupra lor arăți cu roșu cererile SOS (`sos`, live), cu butonul „rezolvat”. Faci formularul de mesaj pe zonă (zonele din contract sau „toată lumea”, scrie în `messages`) și comutatorul deschis/închis și numărul de case pentru fiecare loc. Gata când un mesaj ajunge pe telefon și un bar închis se vede pe hartă.
- [x] Faci panoul de transport: bare „plecări față de locuri” pe sferturi de oră, cu roșu unde nu ajung locurile. Gata când `finale` îl colorează în roșu.
- [x] Creezi alerte automate din simulator când un loc trece de 15 minute, cu tipul `long_queue`. Dacă locul are deja o alertă deschisă, nu mai creezi alta. Gata când apar în lista din panou.
- [x] Faci în panou butonul „raportări simulate”: alegi un loc și un tip de problemă, iar panoul cheamă `/api/report` de 40 de ori, cu id-uri de om la întâmplare. Gata când apare alerta grupată, cu numărul de raportări.

**P2:** oferte de sponsor cu contor, raportul de dimineață.
