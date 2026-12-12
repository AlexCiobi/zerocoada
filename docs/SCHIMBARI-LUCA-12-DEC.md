# Schimbările lui Luca, 12 decembrie seara

**Punctul de plecare:** `git pull` pe 12.12 pe la 18:15. Main era la `08c803f` („app: foaia de rezervare fără mov…”).

## Verificarea cu 3 subagenți (app/, map/, dashboard/ + sim/)

- **app/:** n-a găsit probleme reale. Nu există lila, iar consola nu dă erori.
- **map/:** n-a găsit probleme reale.
- **dashboard/ + sim/:** a găsit 3 lucruri, toate reparate în `49f7fbf`.

## `49f7fbf`, 12.12 la 18:32: zoom-ul la „Du-mă aici” și reparațiile subagenților

| Fișier | Ce s-a modificat |
|---|---|
| `map/src/main.ts` | „Du-mă aici” arată tot drumul, de la tine la destinație, ca în Google Maps, fără zoom out mare. Cauza: `fitBounds` aduna de două ori marginile aplicației (erau deja în `map.setPadding`) și nu ținea cont de înclinare. Acum traseul se încadrează măsurat pe ecran, cu harta înclinată la 35°. |
| `map/src/main.ts` | Banda verde a traseului are contur închis (`route-casing`), iar destinația are un punct verde cu margine albă (`route-end`). |
| `dashboard/index.html` | Iconița din tab era lila `#C9BBFF`, acum e verde `#00E05A`. |
| `sim/src/main.ts` | Dacă lipsea `sim_time`, simulatorul pornea cu NaN; acum pornește de la 0. `main()` are `.catch`, deci o eroare la pornire nu mai rămâne neprinsă. |

## `2a7df4c`, 12.12 la 18:41: butonul de chat și fișa locului

| Fișier | Ce s-a modificat |
|---|---|
| `app/src/components/v4/ChatSheet.tsx` | `ChatFab` (butonul care plutea) a devenit `ChatTabButton`, un buton din bara de taburi. |
| `app/src/components/v4/CapsuleTabBar.tsx` | Butonul de chat stă mereu în capătul din dreapta al barei. Pe Hartă, bara se ascunde cât e deschisă fișa unui loc. |
| `app/src/app/(tabs)/_layout.tsx` | Am scos `<ChatFab />`. |
| `app/src/lib/mapLayout.ts`, `app/src/app/(tabs)/harta.tsx` | Câmp nou `sheetOpen` (intern în aplicație, nu e în contract), ca bara să știe când e deschisă fișa locului. |
| `map/src/style.css` | Fișa unui bar sau restaurant e mai compactă (titlu 22 px, cifra cozii 42 px, rândurile meniului și butoanele mai mici), ocupă cel mult 46% din înălțime și coboară peste locul barei de taburi. |
| `map/src/main.ts` | Harta lasă loc corect pentru fișa care a coborât. |

Totul e verificat în browser pe telefon (390×844), fără erori în consolă.

## Reparația de după publicare, 12.12 la ~19:05

| Fișier | Ce s-a modificat |
|---|---|
| `map/src/style.css` | Butonul „i” al hărții (atribuirea) apărea peste fișa coborâtă. Acum se ascunde cât e deschisă fișa. |

## Publicare (12.12, ~19:00, pe contul lui Luca, cu acordul echipei)

| Ce | Link | Detalii |
|---|---|---|
| Aplicația | https://zerocoada-luca.vercel.app | proiect nou `zerocoada-luca`. Folosește harta de mai jos și API-ul https://zerocoada-api.vercel.app. |
| Harta | https://zerocoada-luca-harta.vercel.app | proiect nou `zerocoada-luca-harta`, cu cheile publice Supabase |
| Panoul | https://zerocoada-panou.vercel.app | republicat cu harta nouă |

Verificat live în browser (390×844): intrarea, Acum, Hartă, fișa lui Bar 3 peste bara de taburi și butonul de chat din bară. Consola nu dă erori. API-ul acceptă cereri de pe domeniul nou (CORS `*`).

Linkurile vechi (zerocoada.vercel.app, zerocoada-map.vercel.app) rămân pe versiunea de dinainte până le republică Alexandru și Andrei.
