# Omul 4: datele, simulatorul, panoul (`shared/data/`, `sim/`, `dashboard/`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.

**10:00-11:00 Datele demo**
- [ ] Scrii `menu.json`: pentru fiecare bar și loc cu mâncare, produsele din secțiunea 2 a contractului cu preț, timp de preparare, vegan. Nu toate barurile au toate produsele. Gata când e pe `main`.
- [ ] Scrii `lineup.json` (2 scene, seara 20:00-04:00, nume de artiști demo) și `transport.json` (trenuri, autobuze și navete între 03:00 și 07:00, cu capacitate). Gata când sunt pe `main`. Toate sunt marcate ca date demo.
- [ ] Scrii `sim/seed.ts`, care golește și încarcă `places` (din geojson-ul Omului 2), `menu_items`, `lineup`, `transport`, `sim_state`. Gata când `npm run seed` umple baza.

**11:00-12:00 Varianta falsă**
- [ ] Scrii `sim/fake.ts`, care la fiecare secundă pune valori la întâmplare în `queues` pentru toate locurile și avansează `sim_time`. Gata când harta Omului 2 își schimbă culorile.
- [ ] Creezi panoul (Vite + React) cu iframe-ul hărții în modul admin și 4 cifre mari citite din `queues`. Îl publici pe Vercel. Gata când linkul arată harta și cifrele.

**12:00-16:00 Simulatorul adevărat (P0)**
- [ ] Scrii clasa `World` (stare curată, fără bază de date): 3.000 de oameni cu poziție, sete, foame, nevoie de toaletă și scenă preferată. La fiecare minut nevoile cresc. Când una trece pragul, omul alege un loc, merge, stă la coadă, e servit. Gata când `world.step()` rulează 480 de minute fără erori.
- [ ] Scrii coada fiecărui loc: `servers` oameni serviți în paralel, fiecare în `service_sec`. `wait_min = people × service_sec / servers / 60`. Gata când cozile cresc la pauzele dintre concerte.
- [ ] Scrii cele două feluri de alegere: fără aplicație omul merge la cel mai apropiat loc. Cu aplicație, un procent `adoption` din oameni folosește `engine.fastest`. Gata când coada medie scade vizibil la `adoption = 0,7`.
- [ ] Scrii bucla principală: citește `sim_state` (pornit, mod, adoption, viteză, scenariu), rulează `step()`, scrie `queues` (cu `wait_min_15` și `trend`), `crowd` (grilă de celule) și `sim_time`. Gata când harta și aplicația arată cozi reale.
- [ ] Scrii `compare`: rulezi două lumi cu aceeași sămânță, una fără aplicație și una cu, și întorci cele două curbe. Asculți `sim_runs` și pui rezultatul în rând. Gata când un rând `pending` devine `done`.
- [ ] Faci în panou graficul „fără aplicație vs cu aplicația” (recharts), cursorul `adoption` și butoanele pornit, oprit, mod. Gata când graficul apare din `sim_runs`.

**16:00-20:30 Scenarii, alerte, transport (P1)**
- [ ] Scrii scenariile ca modificări ale lumii: `rain` (oamenii merg spre zonele acoperite), `delay` (pauza se lungește cu 30 de minute, setea și foamea cresc), `bar_closed` (un bar are `open = false`), `finale` (toți pleacă spre porți și gară în 45 de minute), `heat` (setea crește de două ori mai repede). Gata când fiecare schimbă vizibil cozile.
- [ ] Scrii `forward`: copiezi lumea, aplici scenariul, rulezi 30 de minute fără să scrii în bază și întorci rezultatul din secțiunea 7 a contractului. Gata când panoul primește `before` și `after`.
- [ ] Faci în panou butoanele „ce se întâmplă dacă”: creezi rândul în `sim_runs`, aștepți rezultatul, chemi `/api/plan` și afișezi cifrele dinainte și de după, plus acțiunile. Gata când „Plouă” arată un plan în sub 5 secunde.
- [ ] Simulezi plecarea: oamenii aleg un tren sau autobuz, iar tu scrii `transport.expected_load`. Rezervările din `transport_bookings` mută oameni pe tranșe. Gata când trenul de 04:30 apare plin.
- [ ] Faci în panou lista de alerte (`alerts`, live) cu butonul „trimite echipă”, formularul de mesaj pe zonă (scrie în `messages`), comutatorul deschis/închis și numărul de case pentru fiecare loc. Gata când un mesaj ajunge pe telefon și un bar închis se vede pe hartă.
- [ ] Faci panoul de transport: bare „plecări față de locuri” pe sferturi de oră, cu roșu unde nu ajung locurile. Gata când `finale` îl colorează în roșu.
- [ ] Creezi alerte automate din simulator când un loc trece de 15 minute. Gata când apar în lista din panou.

**P2:** oferte de sponsor cu contor, raportul de dimineață, lista SOS.
