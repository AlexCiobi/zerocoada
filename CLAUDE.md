# ZeroCoadă: reguli pentru orice asistent AI care lucrează în acest repo

Patru oameni lucrează în paralel pe `main`. Fiecare are folderele lui (vezi tabelul din README.md).

- Modifică DOAR folderele omului pentru care lucrezi. Nu „repara” codul din alte foldere: spune ce ar trebui schimbat și la cine.
- `shared/types.ts` și `shared/schema.sql` sunt contractul. Doar Alexandru le modifică. Restul le citesc și le respectă exact (nume de câmpuri, id-uri).
- Id-urile locurilor vin din `shared/data/places.geojson`. Nu inventa altele.
- Nu pune chei sau parole în cod. Citește-le din `.env`. `.env.example` îl modifică doar Alexandru.
- Nu face `git push --force`, nu rescrie istoria, nu șterge fișierele altora.
- Cifrele (cozi, timpi, procente) le calculează codul (`engine/`, `sim/`). AI-ul doar le explică și le transformă în acțiuni. Nu inventa cifre.
- Din `shared/` imporți doar tipuri, cu `import type`. Datele le citești din Supabase.
- `app/package.json` îl modifică doar Omul 3, chiar dacă lucrezi în `app/src/chat/`.
- TypeScript peste tot.
