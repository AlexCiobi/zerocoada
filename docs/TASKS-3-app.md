# Omul 3: aplicația pe telefon și ecranul barmanilor (`app/`, fără `app/src/chat/`)

Contractul (tabele, endpoint-uri, mesaje, id-uri) e în [CONTRACT.md](CONTRACT.md). Planul general e în [PLAN.md](PLAN.md).
Fiecare sarcină spune ce faci, cum și când e gata. Ordinea e ordinea de lucru. Bifezi căsuța când e gata și urcat pe `main`.
P0 = obligatoriu până la 18:00. P1 = până la 20:30. P2 = doar dacă rămâne timp.

**10:00-12:00 Scheletul (varianta falsă)**
- [ ] Creezi aplicația Expo cu expo-router și TypeScript și taburile: Hartă, Caută, Chat, Comenzi, Transport. Gata când pornește în Expo Go și în browser.
- [ ] Faci ecranul de intrare: omul scrie numele, aplicația creează `user_id`, îl salvează pe telefon și scrie rândul în `users`. Gata când rândul apare în Supabase.
- [ ] Faci `src/lib/supabase.ts`, `src/lib/api.ts` (funcții `fastest`, `go`, `chat` care cheamă `API_URL`) și `src/lib/clock.ts` (ora din `sim_state.sim_time`). Gata când `fastest` întoarce date false pe ecran.
- [ ] Afișezi în tabul Chat componenta `ChatScreen` a lui Alexandru și îi dai `userId`, `position` și `onShowOnMap`. Gata când tabul se deschide.

**12:00-16:00 Harta și căutarea (P0)**
- [ ] Faci componenta `MapView`: WebView pe telefon și iframe pe web, cu `MAP_URL?mode=user`, plus funcția `sendToMap(type, payload)` și ascultarea mesajelor din secțiunea 6 a contractului. Gata când `placeClicked` ajunge în aplicație pe telefon și pe web.
- [ ] Ții poziția într-un singur loc (context): o actualizezi din `positionChanged` și o scrii în `users` cel mult o dată la 10 secunde. Gata când poziția din bază se schimbă.
- [ ] Faci tabul Caută: grilă de butoane (Cola, Fanta, Bere, Apă, Pizza, Burger, Shaorma, Toaletă, Apă gratuită, Încărcare brățară) și lista cu 3 rezultate, fiecare cu „3 min drum + 2 min coadă + 1 min preparare = 6 min” și preț. Gata când rezultatele vin din `/api/fastest`.
- [ ] Faci butonul „Pornește”: cheamă `/api/go`, trimite `showRoute` hărții și trece pe tabul Hartă. Gata când traseul apare pe hartă.
- [ ] Publici versiunea web pe Vercel (`npx expo export -p web`). Gata când linkul se deschide pe orice telefon.

**16:00-20:30 Comenzi, transport, restul (P1)**
- [ ] Faci comanda înainte: din fișa unui bar alegi produse, vezi totalul, apeși „Comandă”. Aplicația scrie în `orders` cu `pickup_at = acum + coada de preparare` și un cod de 4 caractere. Gata când rândul apare în bază.
- [ ] Faci tabul Comenzi: comenzile mele, starea lor live și codul QR. Când starea devine `ready`, apare banda „Comanda ta e gata la Bar 3”. Gata când banda apare în sub 2 secunde.
- [ ] Faci ecranul barmanilor la ruta `/bar/[id]` (web): comenzile noi ale barului, butonul „Gata” (pune `status = ready`) și lista produselor cu comutator „s-a terminat” (pune `in_stock = false`). Gata când tot circuitul merge între două dispozitive.
- [ ] Faci tabul Transport: alegi destinația (gara Costinești, Constanța, Mangalia, București), vezi plecările cu ora, bara „cât de plin”, minutele de mers până acolo și recomandarea (prima plecare cu `expected_load` sub capacitate). Gata când lista vine din `transport`.
- [ ] Faci rezervarea locului: alegi tranșa de 15 minute, aplicația scrie în `transport_bookings`, crește `booked` și arată codul QR. Gata când `booked` crește în bază.
- [ ] Afișezi mesajele organizatorului (`messages`, live) ca bandă sus în aplicație. Gata când un mesaj trimis din panou apare pe telefon.
- [ ] Faci butonul de raportare din fișa locului (4 variante dintr-o atingere, scrie în `reports`) și butonul SOS (scrie în `sos` cu poziția și cere drumul la `med-1`). Gata când rândurile apar în bază.

**P2:** alerte „anunță-mă când”, ultimele date salvate cu AsyncStorage și eticheta „date de acum X minute”, taxi împărțit.
