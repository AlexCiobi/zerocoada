# api/ (Alexandru)

- `POST /api/chat` { messages, user_id, position } -> { reply, cards[] }
  Claude cu funcții: cauta_cel_mai_rapid, meniu, program_artisti, transport, plan_noapte, raporteaza.
- `POST /api/plan` { scenario, before, after } -> { actions[] } (cifrele vin din sim, AI-ul scrie acțiunile)
- `POST /api/grupeaza` raportări -> alerte
- Răspunsuri salvate dinainte pentru scenariile din demo (fără internet).

Varianta falsă, până la 12:00: răspuns text fix + o fișă fixă.

Detaliile exacte: [sarcinile](../docs/TASKS-1-alexandru.md) și [contractul](../docs/CONTRACT.md).
