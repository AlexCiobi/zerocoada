# Alexandru: contractul, API-ul, chatul AI (`shared/`, `api/`, `app/src/chat/`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.
Doar tu modifici `docs/CONTRACT.md`, `shared/types.ts`, `shared/schema.sql` și `.env.example`. Când schimbi ceva acolo, anunți echipa.

## Stare 12 dec dimineața (arhitectura scrisă de Opus) — CITEȘTE ÎNTÂI

Gata în cod (nu încă testat cu baza reală): `shared/schema.sql`, `shared/types.ts`, tot `api/` (Next.js 15):
- `api/lib/db.ts` clientul Supabase, `simNow()`, `loadStare()`. `api/lib/engine.ts` calculul fals (linie dreaptă + `queues`), singurul loc de schimbat când vine engine-ul lui Andrei.
- `api/lib/claude.ts` apelul Claude (model din `ANTHROPIC_MODEL`, implicit `claude-opus-5-5`, effort low). `api/lib/tools.ts` funcțiile chatului. `api/lib/report.ts` raportare + alerte. `api/lib/fallback.ts` răspunsuri salvate (goale).
- Rute: `/api/fastest`, `/api/go`, `/api/chat`, `/api/report`, `/api/plan`. CORS în `api/middleware.ts`.
Căsuțele bifate mai jos sunt scrise. ACTUALIZARE ~11:30: pașii 1, 2, 3, 5, 7 sunt făcuți. API live: https://zerocoada-api.vercel.app (Qwen de pe PC prin tunel de pe Mac, LLM_URL în Vercel; Claude rezervă doar cu ANTHROPIC_API_KEY). Rămân 4 (când engine-ul lui Andrei e adevărat, nu varianta falsă), 6, 8.

1. **Supabase (Alexandru, de mână):** proiect nou, regiunea Frankfurt. SQL Editor → lipești tot `shared/schema.sql` → Run. Settings → API: URL, anon key, service_role key în grupul privat. Invită-i pe Andrei, Radu, Luca. Faci `api/.env.local` cu `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`.
2. **Pornești local:** `cd api && npm run dev` (port 3001). Test: `curl -s localhost:3001/api/fastest -H 'content-type: application/json' -d '{"user_id":"t","position":{"lng":28.641,"lat":43.948},"products":["cola"]}'`. Cu baza goală întoarce 3 opțiuni fixe.
3. **Publici:** din rădăcina repo-ului `npx vercel link` (proiect `zerocoada-api`, Root Directory = `api`), pui cele 3 chei cu `npx vercel env add`, apoi `npx vercel --prod`. Anunți echipa când `https://zerocoada-api.vercel.app/api/fastest` răspunde.
4. **Când Andrei urcă `engine/index.ts`:** în `api/lib/engine.ts` ștergi tot de sub „varianta falsă” și lași `export { fastest, route, walkMin } from '../../engine'`. `npm run typecheck`.
5. **`app/src/chat/ChatScreen.tsx`** (după ce Radu urcă Expo). Props = `ChatScreenProps` din `shared/types.ts`. Doar componente React Native de bază, stil din `docs/DESIGN.md`. Ține lista de mesaje în state, trimite `POST {apiUrl}/api/chat` cu `{ messages, user_id: userId, position }`, afișează `reply` ca bulă și `cards` sub ea: `place` = cardul de rezultat din DESIGN.md + buton „ARATĂ PE HARTĂ” care cheamă `onShowOnMap(card.option)`; `transport` și `lineup` = card simplu cu text; `plan` = listă de pași cu ora. Bulă om: fundal `accent`, text `accentText`, dreapta. Bulă asistent: `surface`, stânga. Indicator „...” cât așteaptă. 3 sugestii apăsabile când lista e goală: „Vreau ceva rece sub 15 lei”, „Unde e cea mai liberă toaletă?”, „Cum ajung la gară după concert?”.
6. **10 întrebări de test** prin chat (cele 3 de mai sus + „o bere și un hotdog în același loc”, „ce cântă acum”, „meniul de la bar-2”, „nu curge apă la water-2”, „ceva vegan de mâncare”, „vreau la Constanța”, „unde încarc brățara”). Repari doar ce e greșit în `SYSTEM` sau `tools.ts`.
7. **`plan_noapte(artisti, mancare, destinatie)`** în `api/lib/tools.ts`: citește `lineup`, cheamă `fastest` pentru mâncare înainte de artist și `transport` după ultimul, pune o fișă `{ type: 'plan', steps }`.
8. **Fallback:** copiezi răspunsurile bune de la pasul 6 în `CHAT` și planurile celor 5 scenarii în `PLAN` din `api/lib/fallback.ts`.

**10:00-10:45 Contractul (toți așteaptă după tine)**
- [x] Creezi proiectul Supabase și îi inviți pe ceilalți 3. Pui cheile în grupul privat. Gata când toți au `.env` completat.
- [x] Scrii `shared/schema.sql` după secțiunea 3 din contract, fără chei străine și cu RLS oprit, și îl rulezi în Supabase. Pornești actualizările live pe tabelele din listă. Gata când tabelele apar în Supabase.
- [x] Scrii `shared/types.ts` cu câte un tip pentru fiecare tabel din secțiunea 3, plus `Cerere`, `Stare`, `Optiune`, `Card`, `MapMessage`, `Kpi`, `ForwardResult` și `CompareResult`. Gata când e urcat pe `main` și anunți echipa.

**10:45-12:00 Varianta falsă**
- [x] Creezi aplicația Next.js în `api/` și pornești `experimental.externalDir` în `next.config`, altfel nu poate importa `../engine` și `../shared`. O publici din rădăcina repo-ului, nu din `api/`: proiectul Vercel se numește `zerocoada-api` și are Root Directory = `api`, apoi rulezi `npx vercel --prod` din rădăcină. Pui cele 3 chei în setările proiectului. Gata când `https://zerocoada-api.vercel.app` răspunde.
- [x] Faci `/api/fastest`. Până urcă Andrei varianta falsă din `engine/`, întorci 3 opțiuni fixe direct din endpoint, ca Radu să nu aștepte. Apoi citești din Supabase `places`, `menu_items`, `queues` și `reservations`, iei `now` din `sim_state.sim_time` și chemi `engine.fastest`. Gata când un `curl` întoarce 3 opțiuni.
- [x] Faci `/api/chat` care întoarce un text fix și o fișă fixă. Gata când Radu îl poate chema din aplicație.
- [x] După ce Radu a urcat proiectul Expo, faci componenta `app/src/chat/ChatScreen.tsx` cu lista de mesaje, câmpul de text și o fișă de loc. Primește `userId`, `position`, `apiUrl` și `onShowOnMap` (secțiunea 8 din contract) și cheamă singură `/api/chat`. Gata când Radu o afișează în tabul Chat.

**12:00-16:00 Chatul adevărat (P0)**
- [x] Legi Claude în `/api/chat` cu funcții pe care le poate apela: `cauta_cel_mai_rapid(products, category, place_type, max_price, vegan)`, `meniu(place_id)`, `program_artisti()`, `transport(destination)`. Fiecare funcție citește din Supabase sau cheamă `engine`. Gata când „vreau ceva rece sub 15 lei” întoarce 3 fișe corecte.
- [x] Scrii instrucțiunile modelului: răspunde scurt, în română, nu inventează cifre, folosește mereu funcțiile pentru timpi și prețuri, iar răspunsul util stă în fișe. Gata când 10 întrebări de test dau răspunsuri corecte.
- [x] Faci fișele din chat: nume, timp total cu cele 3 bucăți, preț, butonul „arată pe hartă”, care cheamă `onShowOnMap(option)` primită de la Radu. Gata când butonul desenează traseul pe hartă.
- [x] Faci `/api/go`, care scrie rezervarea când omul apasă „Pornește”. Îl cheamă aplicația lui Radu. Gata când rândul apare în `reservations`.
- [x] Tratezi cererile combinate („o bere și un hotdog în același loc”): modelul trimite ambele produse în `products`, iar `engine` caută locurile care le au pe amândouă. Pentru „ceva rece” sau „ceva de mâncare” modelul trimite `category`. Gata când întoarce un loc cu ambele produse.

**16:00-20:30 AI pentru organizator și restul (P1)**
- [x] Faci `/api/report` primul din acest bloc, pentru că îl așteaptă Radu și Luca: scrie raportarea în `reports`, apoi adună raportările pe loc și tip și creează o alertă (sau crește `count`) când sunt cel puțin 5 în 10 minute de festival. Gata când 5 raportări fac o alertă în panou.
- [x] Faci `/api/plan`: primești scenariul și tot rezultatul `forward` (secțiunea 7 din contract) și ceri modelului 3-5 acțiuni concrete, fiecare legată de un loc din `per_place` sau de o plecare din `transport`. Îl cheamă panoul lui Luca. Gata când butonul „Plouă” din panou afișează acțiunile.
- [ ] Salvezi în `api/fallback/` răspunsurile pentru cele 5 scenarii și pentru 5 întrebări de demo. Dacă cererea către model pică, întorci răspunsul salvat. Gata când chatul și planul merg cu internetul oprit la model.
- [ ] Adaugi funcția `plan_noapte(artisti, mancare, destinatie)`, care întoarce o fișă `plan` cu pași pe ore. Gata când „vreau să-l văd pe X, să mănânc și să prind trenul” dă un plan cu ore.
- [ ] Adaugi în chat funcția `raporteaza(place_id, kind, text)`, care folosește același cod ca `/api/report`. Gata când „nu curge apă la water-2”, scris în chat, apare în `reports`.

**Verificări:** la 13:00, 16:00 și 18:00 pornești totul pe laptopul tău și bifezi lista de verificare comună din PLAN.md.
