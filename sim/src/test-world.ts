// Verificare fără bază de date: npm test
import { World } from './world'
import { loadData } from './data'

const data = loadData()
const t0 = Date.now()
const w = new World(data, 42, 0)
w.run(480)
console.log(`480 min fără erori în ${Date.now() - t0} ms, ora ${w.now}`)

const cmp = World.compare(data, 0.7, 480)
const avg = (a: { avg_wait: number }[]) => (a.reduce((s, x) => s + x.avg_wait, 0) / a.length).toFixed(1)
console.log(`coada medie: fără aplicație ${avg(cmp.no_app)} min, cu aplicația (0,7) ${avg(cmp.app)} min`)
const peak = (a: { avg_wait: number }[]) => Math.max(...a.map(x => x.avg_wait)).toFixed(1)
console.log(`vârf: fără ${peak(cmp.no_app)} min, cu ${peak(cmp.app)} min`)
console.log('curba fără (din oră în oră):', cmp.no_app.filter((_, i) => i % 6 === 0).map(x => x.avg_wait).join(' '))

const live = new World(data, 42, 0.7)
live.run(240)
console.log('redirecționați după 4 ore:', live.redirected)
for (const s of ['rain', 'delay', 'bar_closed', 'finale', 'heat'] as const) {
  const r = live.forward(s, 30, s === 'bar_closed' ? { place_id: 'bar-1' } : null)
  console.log(`${s.padEnd(10)} înainte ${r.before.avg_wait_min} / max ${r.before.max_wait_min} (${r.before.worst_place_id})  după ${r.after.avg_wait_min} / max ${r.after.max_wait_min} (${r.after.worst_place_id}), pleacă în 30: ${r.after.people_leaving_30}`)
}
const late = new World(data, 42, 0.7); late.run(500)
const byDest: Record<string, number> = {}
for (const l of late.transportLoad()) { const d = data.transport.find(t => t.id === l.transport_id)!.destination; byDest[d] = (byDest[d] ?? 0) + l.expected_load }
console.log('oameni pe capăt de linie la 04:20:', byDest)
// fiecare destinație a oamenilor (bucuresti, constanta, mangalia, gara) trebuie să-și găsească plecări
for (const want of ['Otopeni', 'Constanța', 'Mangalia', 'gara']) if (!Object.entries(byDest).some(([d, n]) => d.includes(want) && n > 0)) throw new Error(`nimeni nu pleacă spre ${want}`)
const full = late.transportLoad().filter(l => l.expected_load > l.capacity)
console.log('plecări supraaglomerate la 04:20:', full.map(f => `${f.transport_id} ${f.expected_load}/${f.capacity}`).join(', ') || 'niciuna')
console.log('celule aglomerație:', late.crowdRows().length, '| rânduri cozi:', late.queueRows().length)
