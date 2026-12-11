# Alexandru: contractul, API-ul, chatul AI (`shared/`, `api/`, `app/src/chat/`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.

**10:00-10:45 Contractul (toți așteaptă după tine)**
- [ ] Creezi proiectul Supabase și îi inviți pe ceilalți 3. Pui cheile în grupul privat. Gata când toți au `.env` completat.
- [ ] Scrii `shared/schema.sql` după secțiunea 3 din contract și îl rulezi în Supabase. Pornești actualizările live pe tabelele din listă. Gata când tabelele apar în Supabase.
- [ ] Scrii `shared/types.ts` cu tipurile `Place`, `MenuItem`, `Queue`, `Optiune`, `Card`, `Order`, `Transport`, `Report`, `Alert`, `Message`, `SimState`, `SimRun`. Gata când e urcat pe `main` și anunți echipa.

**10:45-12:00 Varianta falsă**
- [ ] Creezi aplicația Next.js în `api/` și o publici pe Vercel. Pui `API_URL` în `.env.example`. Gata când linkul răspunde.
- [ ] Faci `/api/fastest` care cheamă `engine.fastest` (la început varianta falsă a Omului 2). Gata când un `curl` întoarce 3 opțiuni.
- [ ] Faci `/api/chat` care întoarce un text fix și o fișă fixă. Gata când Omul 3 îl poate chema din aplicație.
- [ ] Faci componenta `app/src/chat/ChatScreen.tsx` cu lista de mesaje, câmpul de text și o fișă de loc. Gata când Omul 3 o afișează în tabul Chat.

**12:00-16:00 Chatul adevărat (P0)**
- [ ] Legi Claude în `/api/chat` cu funcții pe care le poate apela: `cauta_cel_mai_rapid(product, place_type, max_price, vegan)`, `meniu(place_id)`, `program_artisti()`, `transport(destination)`. Fiecare funcție citește din Supabase sau cheamă `engine`. Gata când „vreau ceva rece sub 15 lei” întoarce 3 fișe corecte.
- [ ] Scrii instrucțiunile modelului: răspunde scurt, în română, nu inventează cifre, folosește mereu funcțiile pentru timpi și prețuri, iar răspunsul util stă în fișe. Gata când 10 întrebări de test dau răspunsuri corecte.
- [ ] Faci fișele din chat: nume, timp total cu cele 3 bucăți, preț, butonul „arată pe hartă” care cheamă funcția primită de la Omul 3 (`onShowOnMap(option)`). Gata când butonul desenează traseul pe hartă.
- [ ] Faci `/api/go`, care scrie rezervarea când omul apasă „Pornește”. Gata când rândul apare în `reservations`.
- [ ] Tratezi cererile combinate („o bere și un hotdog în același loc”): cauți locurile care au ambele produse. Gata când întoarce un singur loc cu ambele.

**16:00-20:30 AI pentru organizator și restul (P1)**
- [ ] Faci `/api/plan`: primești cifrele dinainte și de după scenariu și ceri modelului 3-5 acțiuni concrete, fiecare legată de un loc. Gata când butonul „Plouă” din panou afișează acțiunile.
- [ ] Salvezi în `api/fallback/` răspunsurile pentru cele 5 scenarii și pentru 5 întrebări de demo. Dacă cererea către model pică, întorci răspunsul salvat. Gata când chatul și planul merg cu internetul oprit la model.
- [ ] Adaugi funcția `plan_noapte(artisti, mancare, destinatie)`, care întoarce o fișă `plan` cu pași pe ore. Gata când „vreau să-l văd pe X, să mănânc și să prind trenul” dă un plan cu ore.
- [ ] Adaugi funcția `raporteaza(place_id, kind, text)` și `/api/grupeaza`, care adună raportările pe loc și tip și creează o alertă când sunt cel puțin 5 în 10 minute. Gata când 5 raportări fac o alertă în panou.

**Verificări:** la 13:00, 16:00 și 18:00 pornești totul pe laptopul tău și bifezi lista de verificare comună din PLAN.md.
