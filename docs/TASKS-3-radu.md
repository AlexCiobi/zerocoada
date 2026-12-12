
## NOU 12 dec seara: prima pagină „Acum” + chat în buton rotund (decizia lui Alexandru)
Model de copiat: `docs/design/app.html` (secțiunea `#acum`, `#fab`, `#chat` ca foaie). Pornești cu `python3 -m http.server 4310` din `docs/design`.
- [ ] Taburi: **Acum · Hartă · Comenzi · Plecare**. Scoți tabul Chat și tabul Caută. Aplicația pornește pe **Acum**, nu pe hartă.
- [ ] Tabul Acum citește `GET {API}/api/acasa?lng=&lat=` (tip `AcasaResponse` din shared/types.ts), reîncărcat la 20 s:
  artistul de acum + bara setului + cine urmează; căsuța de căutare; sfatul (`tip`); „Festivalul acum” (`pulse`, egalizator); 4 plăci „Cel mai rapid acum” (`quick`, apăsat = `startRoute(option)`); ultima navetă (`last_ride`).
- [ ] Căsuța de căutare: trimite întrebarea la `POST /api/chat` cu un singur mesaj, arată `reply` + primele 2 fișe sub ea și butonul „Continuă în chat”, care deschide chatul cu aceeași conversație.
- [ ] Butonul rotund de chat, dreapta jos, pe toate ecranele (62 px, accent). Pe hartă stă deasupra panoului de jos. Apăsat = foaie de jos (sus la 58 px, colțuri 34 px) cu `ChatScreen` înăuntru, închisă cu săgeata sau tap pe fundal.
- [ ] „Caută” (grila cu produse) rămâne ca pagină deschisă din butonul „Toate produsele și locurile” de pe Acum.
- [ ] Istoricul trimis la /api/chat include `cards` la mesajele asistentului (ChatScreen o face deja).
