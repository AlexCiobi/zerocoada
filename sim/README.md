# sim/ (Omul 4)

- 3.000 de oameni cu sete, foame, toaletă, artiști preferați; se mișcă după program
- fiecare loc: număr de case + timp de servire; cozile rezultă din calcul
- scrie la fiecare pas: queues, crowd, cât de plin e fiecare tren și cifrele mari din sim_state
- citește din places ce a schimbat panoul (loc închis, număr de case)
- primește cererile panoului prin tabelul sim_runs și pune rezultatul în același rând
- moduri fără aplicație / cu aplicația, cursor pentru câți folosesc aplicația, viteză x60
- scenarii: ploaie, artist întârziat, bar închis, final de concert, caniculă (citite din sim_state)
- `forward(30 min)`: rulează înainte și întoarce cifrele, fără să schimbe starea de acum

Varianta falsă, până la 12:00: scrie cozi la întâmplare în queues.

Detaliile exacte: [sarcinile](../docs/TASKS-4-sim-panou.md) și [contractul](../docs/CONTRACT.md).
