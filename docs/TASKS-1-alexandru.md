# Alexandru: contractul, API-ul, chatul AI (`shared/`, `api/`, `app/src/chat/`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.
Doar tu modifici `docs/CONTRACT.md`, `shared/types.ts`, `shared/schema.sql` și `.env.example`. Când schimbi ceva acolo, anunți echipa.

**10:00-10:45 Contractul (toți așteaptă după tine)**
- [ ] Creezi proiectul Supabase și îi inviți pe ceilalți 3. Pui cheile în grupul privat. Gata când toți au `.env` completat.
- [ ] Scrii `shared/schema.sql` după secțiunea 3 din contract, fără chei străine și cu RLS oprit, și îl rulezi în Supabase. Pornești actualizările live pe tabelele din listă. Gata când tabelele apar în Supabase.
- [ ] Scrii `shared/types.ts` cu câte un tip pentru fiecare tabel din secțiunea 3, plus `Cerere`, `Stare`, `Optiune`, `Card`, `MapMessage`, `Kpi`, `ForwardResult` și `CompareResult`. Gata când e urcat pe `main` și anunți echipa.

**10:45-12:00 Varianta falsă**
- [ ] Creezi aplicația Next.js în `api/` și pornești `experimental.externalDir` în `next.config`, altfel nu poate importa `../engine` și `../shared`. O publici din rădăcina repo-ului, nu din `api/`: proiectul Vercel se numește `zerocoada-api` și are Root Directory = `api`, apoi rulezi `npx vercel --prod` din rădăcină. Pui cele 3 chei în setările proiectului. Gata când `https://zerocoada-api.vercel.app` răspunde.
- [ ] Faci `/api/fastest`. Până urcă Omul 2 varianta falsă din `engine/`, întorci 3 opțiuni fixe direct din endpoint, ca Omul 3 să nu aștepte. Apoi citești din Supabase `places`, `menu_items`, `queues` și `reservations`, iei `now` din `sim_state.sim_time` și chemi `engine.fastest`. Gata când un `curl` întoarce 3 opțiuni.
- [ ] Faci `/api/chat` care întoarce un text fix și o fișă fixă. Gata când Omul 3 îl poate chema din aplicație.
- [ ] După ce Omul 3 a urcat proiectul Expo, faci componenta `app/src/chat/ChatScreen.tsx` cu lista de mesaje, câmpul de text și o fișă de loc. Primește `userId`, `position`, `apiUrl` și `onShowOnMap` (secțiunea 8 din contract) și cheamă singură `/api/chat`. Gata când Omul 3 o afișează în tabul Chat.

**12:00-16:00 Chatul adevărat (P0)**
- [ ] Legi Claude în `/api/chat` cu funcții pe care le poate apela: `cauta_cel_mai_rapid(products, category, place_type, max_price, vegan)`, `meniu(place_id)`, `program_artisti()`, `transport(destination)`. Fiecare funcție citește din Supabase sau cheamă `engine`. Gata când „vreau ceva rece sub 15 lei” întoarce 3 fișe corecte.
- [ ] Scrii instrucțiunile modelului: răspunde scurt, în română, nu inventează cifre, folosește mereu funcțiile pentru timpi și prețuri, iar răspunsul util stă în fișe. Gata când 10 întrebări de test dau răspunsuri corecte.
- [ ] Faci fișele din chat: nume, timp total cu cele 3 bucăți, preț, butonul „arată pe hartă”, care cheamă `onShowOnMap(option)` primită de la Omul 3. Gata când butonul desenează traseul pe hartă.
- [ ] Faci `/api/go`, care scrie rezervarea când omul apasă „Pornește”. Îl cheamă aplicația Omului 3. Gata când rândul apare în `reservations`.
- [ ] Tratezi cererile combinate („o bere și un hotdog în același loc”): modelul trimite ambele produse în `products`, iar `engine` caută locurile care le au pe amândouă. Pentru „ceva rece” sau „ceva de mâncare” modelul trimite `category`. Gata când întoarce un loc cu ambele produse.

**16:00-20:30 AI pentru organizator și restul (P1)**
- [ ] Faci `/api/report` primul din acest bloc, pentru că îl așteaptă Omul 3 și Omul 4: scrie raportarea în `reports`, apoi adună raportările pe loc și tip și creează o alertă (sau crește `count`) când sunt cel puțin 5 în 10 minute de festival. Gata când 5 raportări fac o alertă în panou.
- [ ] Faci `/api/plan`: primești scenariul și tot rezultatul `forward` (secțiunea 7 din contract) și ceri modelului 3-5 acțiuni concrete, fiecare legată de un loc din `per_place` sau de o plecare din `transport`. Îl cheamă panoul Omului 4. Gata când butonul „Plouă” din panou afișează acțiunile.
- [ ] Salvezi în `api/fallback/` răspunsurile pentru cele 5 scenarii și pentru 5 întrebări de demo. Dacă cererea către model pică, întorci răspunsul salvat. Gata când chatul și planul merg cu internetul oprit la model.
- [ ] Adaugi funcția `plan_noapte(artisti, mancare, destinatie)`, care întoarce o fișă `plan` cu pași pe ore. Gata când „vreau să-l văd pe X, să mănânc și să prind trenul” dă un plan cu ore.
- [ ] Adaugi în chat funcția `raporteaza(place_id, kind, text)`, care folosește același cod ca `/api/report`. Gata când „nu curge apă la water-2”, scris în chat, apare în `reports`.

**Verificări:** la 13:00, 16:00 și 18:00 pornești totul pe laptopul tău și bifezi lista de verificare comună din PLAN.md.
