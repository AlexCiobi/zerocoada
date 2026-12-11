# ZeroCoadă

Aplicație pentru festivaluri mari (Beach Please, NIBIRU): îți arată unde iei ce vrei cel mai repede
(drum + coadă + preparare), cum pleci acasă fără să stai ore la gară și îi arată organizatorului
unde se blochează festivalul înainte să se blocheze.

HACKSTAGE, 12-13 decembrie 2026. Echipa quantex.

## Cine ce face

| Folder | Cine | Ce e |
|---|---|---|
| `shared/types.ts`, `shared/schema.sql`, `.env.example`, `docs/CONTRACT.md` | Alexandru | contractul: cum arată datele, tabelele din Supabase |
| `api/` | Alexandru | chatul AI, planul pentru organizator, gruparea raportărilor |
| `app/src/chat/` | Alexandru | ecranul de chat din aplicație |
| `map/` | Omul 2 | harta 3D (MapLibre), pagină separată, `?mode=user` / `?mode=admin` |
| `engine/` | Omul 2 | calculul „cel mai rapid”: drum + coadă la sosire + preparare |
| `shared/data/places.geojson`, `paths.json` | Omul 2 | toate locurile, cu id-uri fixe (`bar-1`, `food-2`, `wc-3`) |
| `app/` (fără `src/chat/`) | Omul 3 | aplicația Expo: taburi, căutare, comenzi, ecran barmani, transport, SOS |
| `shared/data/menu.json`, `transport.json`, `lineup.json` | Omul 4 | datele demo |
| `sim/` | Omul 4 | simulatorul cu 3.000 de oameni și scenariile |
| `dashboard/` | Omul 4 | panoul organizatorului |

Fiecare folder are un README cu ce trebuie să facă.

## Citește înainte să începi

- [docs/PLAN.md](docs/PLAN.md): ce face aplicația, uneltele, programul zilei, lista de verificare comună
- [docs/CONTRACT.md](docs/CONTRACT.md): tabelele, endpoint-urile, mesajele hărții, id-urile, ceasul festivalului
- Sarcinile tale, cu căsuțe de bifat:
  - [Alexandru: contractul, API-ul, chatul AI](docs/TASKS-1-alexandru.md)
  - [Omul 2: harta 3D și calculul](docs/TASKS-2-harta.md)
  - [Omul 3: aplicația și ecranul barmanilor](docs/TASKS-3-app.md)
  - [Omul 4: datele, simulatorul, panoul](docs/TASKS-4-sim-panou.md)

## Reguli

1. Umbli doar în folderele tale. Vrei ceva de la altul? I-o ceri lui.
2. `shared/types.ts` și `shared/schema.sql` le modifică doar Alexandru.
3. Primul lucru urcat de fiecare e o variantă falsă care respectă contractul, ca să pornească totul la orice `git pull`.
4. Cheile nu intră în git. Fiecare folder are `.env`-ul lui (ignorat), cu numele din `.env.example`. Dacă îți trebuie o cheie nouă, i-o ceri lui Alexandru, care o trece în `.env.example`.
5. Fiecare folder pornește cu `npm run dev`. Scrie comanda în README-ul folderului tău.
6. Niciodată `git push --force`.

## Ciclul de lucru (la 30-60 de minute, cât timp merge)

```
git add .
git commit -m "harta: culori pe cozi"
git pull --rebase
git push
```

Conflict? Rezolvi fișierul, apoi `git add .` și `git rebase --continue`.
Mesajul de commit începe cu folderul: `harta:`, `app:`, `api:`, `sim:`, `panou:`, `engine:`.

## Verificări comune: 13:00, 16:00, 18:00

Pull pe laptopul lui Alexandru, pornim tot și bifăm:
- [ ] harta se încarcă și cozile își schimbă culoarea
- [ ] „Cola” dă 3 rezultate cu traseu pe hartă
- [ ] chatul răspunde cu fișe
- [ ] o comandă ajunge la ecranul barmanului, iar „gata” ajunge înapoi pe telefon
- [ ] panoul arată cifrele și butoanele de scenariu merg

## Program

- 10:00-10:45 contractul (Alexandru) și id-urile locurilor (Omul 2). Ceilalți își instalează mediul de lucru.
- până la 12:00 variantele false urcate de toți
- până la 18:00 tot ce e obligatoriu: harta, „cel mai rapid”, simulatorul fără/cu aplicație, chatul, panoul
- 21:00 nu mai adăugăm nimic, doar repetăm demo-ul
