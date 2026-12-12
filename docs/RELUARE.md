# Reluare sesiune (12 dec, după-amiază)

## Gata și publicat (https://zerocoada-api.vercel.app)
- API: /api/chat (Qwen pe PC prin tunel + cale rapidă + fallback salvat), /api/fastest, /api/go, /api/report (atomic în SQL, o alertă + contor), /api/plan (~1,3 s, calculat din cifre; `ai:true` = reformulare Qwen), /api/sensor.
- Cameră: /camera.html (MediaPipe persoane + fețe, zoom pe zonă, interval estimat). Versiunea stabilă: /camera-v1.html și tag git `camera-v1`.
- Intervalul camerei ajunge în queues.people_lo/hi, în engine (Optiune.camera), în chat (Qwen zice „măsurată live de cameră”) și pe fișele din ChatScreen.

## Pentru Radu (aplicația): interfața e gata, de aici o preiei tu
- **Ce copiezi:** prototipul `docs/design/app.html` (toate ecranele, cu date live). Pornești din `docs/design` cu `python3 -m http.server 4310`, apoi deschizi http://localhost:4310/app.html.
- **Valorile exacte** (culori pentru `theme.ts`, fonturi, mărimi, sticlă cu `expo-blur`, fiecare ecran pe rând): `docs/design/INTERFATA.md`.
- **Instalezi:** `npx expo install expo-blur @expo-google-fonts/bricolage-grotesque @expo-google-fonts/dm-sans`. Pozele de fundal sunt în `docs/design/img/`, le copiezi în `app/assets/images/`.
- **Chatul:** `app/src/chat/ChatScreen.tsx` merge cu `/api/chat`. Filtrul pentru mesaje vulgare, droguri și hărțuire e deja în API, deci în aplicație nu ai nimic de făcut. Mai trebuie doar refăcut ChatScreen în stilul din `app.html`.
- **Comenzile** sunt deocamdată locale în prototip. În aplicație le scrii în tabelul `orders`, după contract.

## Următorul pas: design
1. Portează docs/design/chat-glass.html în ChatScreen.tsx (Radu: `npx expo install expo-blur expo-linear-gradient`).
2. Actualizează docs/DESIGN.md cu paleta nouă: fundal #05060B, lime #C8FF3D, violet #8E6BFF, coral #FF5C8A, SF Pro, sticlă cu blur. Fără branding Beach Please / NIBIRU.

## Chat AI (12 dec, ~14:30)
- Tunelul spre Qwen îl păzește `scripts/tunel.sh` (rulează pe Mac: `nohup scripts/tunel.sh > /tmp/tunel.log 2>&1 &`). Dacă pică, îl repornește și scrie adresa nouă în Supabase Storage `config/llm_url.txt`; API-ul o citește singur în 15 s, fără redeploy. Oprire: `pkill -f scripts/tunel.sh; pkill -f "cloudflared tunnel"`.
- Când modelul nu răspunde, 20 s răspundem direct din rezervă (`lib/fallback.ts`: rapoarte cu loc, planuri, multe sinonime).
- Aplicația trimite înapoi fișele arătate (`ChatMessage.cards`, opțional): „acolo”, „al doilea” merg.
- `raporteaza` arată singură alternativele; planul = o singură fișă, fraza scrisă din cod (~6 s în loc de 18 s); programul serii e direct în prompt.
- Deploy API: commitul din vârf trebuie să fie al lui Alexandru, altfel Vercel îl pune BLOCKED (cont gratuit).

## Deschis
- Luca: simulatorul să nu suprascrie cozile cu source='camera' actualizate în ultimele 30 s.
- Andrei: servers/service_sec realiste; când Dijkstra e gata, în api/lib/engine.ts: `export { fastest, route, walkMin } from '../../engine'`.
- Tunelul cloudflared rulează pe Mac (URL-ul se schimbă la repornire, apoi actualizezi LLM_URL în Vercel). Oprește-l diseară.
- După hackathon: șterge tokenul Supabase dat în chat.
