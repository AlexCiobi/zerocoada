# ZeroCoadă: reguli pentru orice asistent AI care lucrează în acest repo

Patru oameni lucrează în paralel pe `main`. Fiecare are folderele lui (vezi tabelul din README.md).

- Modifică DOAR folderele omului pentru care lucrezi. Nu „repara” codul din alte foldere: spune ce ar trebui schimbat și la cine.
- `shared/types.ts` și `shared/schema.sql` sunt contractul. Doar Alexandru le modifică. Restul le citesc și le respectă exact (nume de câmpuri, id-uri).
- Id-urile locurilor vin din `shared/data/places.geojson`. Nu inventa altele.
- Nu pune chei sau parole în cod. Citește-le din `.env`. `.env.example` îl modifică doar Alexandru.
- Nu face `git push --force`, nu rescrie istoria, nu șterge fișierele altora.
- Cifrele (cozi, timpi, procente) le calculează codul (`engine/`, `sim/`). AI-ul doar le explică și le transformă în acțiuni. Nu inventa cifre.
- Din `shared/` imporți doar tipuri, cu `import type`. Datele le citești din Supabase.
- `app/package.json` îl modifică doar Radu, chiar dacă lucrezi în `app/src/chat/`.
- TypeScript peste tot.
- Interfața urmează exact `docs/DESIGN.md` (culori, litere, forme). Nu inventa alt stil.

## Economisește tokenii (avem buget mic pentru toată ziua)

- Citește doar: acest fișier, sarcina ta din `docs/TASKS-*.md` și secțiunea din `docs/CONTRACT.md` pe care o numește sarcina. `docs/DESIGN.md` doar când faci interfață. Nu citi tot repo-ul, nu citi folderele altora, niciodată `node_modules`, `dist`, `.expo` sau fișiere lock.
- O sarcină (o căsuță) pe conversație. Când e bifată și urcată, omul dă `/clear`.
- Răspunsuri scurte: fără rezumate, fără explicații de cod, fără planuri lungi. Scrii codul, spui într-o frază ce ai făcut și cum se verifică.
- Fără subagenți și fără căutări pe web, decât dacă omul cere.
- Nu reciti un fișier pe care tocmai l-ai scris. Nu rula build-ul complet după fiecare schimbare, doar la final sau când omul cere.
- La erori citește doar ultimele 30 de linii din log (`| tail -30`).
- Instalezi pachete doar dacă sarcina le cere.
- Schimbări repetitive sau în mai multe fișiere (redenumiri, culori, texte, verificări în masă): fă-le dintr-un singur script rulat în terminal, nu editare cu editare. Scriptul afișează doar rezumatul (ce fișiere a schimbat, câte locuri). Logica dintr-un singur fișier o editezi direct.

## Git și publicare (12 dec seara, citește înainte de orice)

- **Înainte să începi:** `git status`. Dacă ai fișiere modificate: `git add . && git commit -m "..."`. Apoi `git pull --rebase`. Abia după aceea lucrezi.
- **Când termini:** commit, `git pull --rebase`, `git push`. Niciodată `--force`. La conflict păstrezi ce au făcut ceilalți și pui peste doar schimbarea ta.
- Totul stă pe ramura `main`. Nu face alte ramuri.
- **Linkurile publice (le dăm juriului doar pe astea):**
  - aplicația: **https://zerocoada.vercel.app** (contul lui Alexandru). NU `zerocoada-app.vercel.app`: e pe contul lui Radu și a rămas pe versiunea veche.
  - harta: https://zerocoada-map.vercel.app (publică Andrei)
  - panoul: https://zerocoada-panou.vercel.app (publică Luca)
  - API: https://zerocoada-api.vercel.app (publică Alexandru)
- **Aplicația o publică doar Alexandru.** După ce urci ceva în `app/`, îi spui și o republică. Pașii, dacă trebuie făcuți de altcineva pe contul lui:
  ```
  cd app && npx expo export -p web --output-dir /tmp/zc-dist
  mv /tmp/zc-dist/assets/node_modules /tmp/zc-dist/assets/nm
  grep -rl "assets/node_modules" /tmp/zc-dist | xargs sed -i '' 's#assets/node_modules/#assets/nm/#g'
  echo '{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}' > /tmp/zc-dist/vercel.json
  cd /tmp/zc-dist && vercel deploy --prod --yes   # proiectul zerocoada-app, apoi: vercel alias set <url> zerocoada.vercel.app
  ```
  Pasul cu `mv` e obligatoriu: Vercel nu urcă folderele numite `node_modules`, fără el lipsesc fonturile și aplicația crapă cu „A network error occurred”.
- **Designul actual e v6:** negru `#050605`, alb, verde `#00E05A` (vezi `docs/design/INTERFATA.md`). Lila `#C9BBFF` nu se mai folosește nicăieri.
