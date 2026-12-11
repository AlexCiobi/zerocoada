# shared/

- `types.ts` (Alexandru): tipurile comune: Place, MenuItem, Queue, Order, Train, Report, Alert, Message.
- `schema.sql` (Alexandru): tabelele din Supabase: places, menu_items, lineup, transport, queues, crowd, users,
  reservations, orders, transport_bookings, reports, alerts, messages, sim_state.
- `data/places.geojson` (Omul 2): fiecare loc cu id fix, tip (bar, food, wc, water, shower, topup, gate, medical, stage, charging),
  coordonate, număr de case, timp de servire.
- `data/menu.json`, `data/transport.json`, `data/lineup.json` (Omul 4): date demo.

Realtime pornit pe: queues, orders, messages, alerts.

Forma exactă a datelor: [contractul](../docs/CONTRACT.md).
