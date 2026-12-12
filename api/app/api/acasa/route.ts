// Prima pagină a aplicației (tabul Acum): cine cântă, cât de plin e, cel mai rapid loc pe nevoi, un sfat.
// Cifrele vin din simulare (queues.wait_min / wait_min_15) și din engine. Fără model: răspunde în < 1 s.
import { fastest } from '../../../lib/engine'
import { db, loadStare, simNow, json, bad } from '../../../lib/db'
import type { AcasaKind, AcasaResponse, Cerere, Lineup, LngLat, Transport } from '../../../../shared/types'

const QUICK: { kind: AcasaKind; label: string; req: Partial<Cerere>; types: string[] }[] = [
  { kind: 'drink', label: 'De băut', req: { category: 'drink' }, types: ['bar'] },
  { kind: 'food', label: 'Mâncare', req: { category: 'food' }, types: ['food'] },
  { kind: 'wc', label: 'Toaletă', req: { place_type: 'wc' }, types: ['wc'] },
  { kind: 'water', label: 'Apă gratuită', req: { place_type: 'water' }, types: ['water'] },
]
const min = (a: string, b: string) => (new Date(a).getTime() - new Date(b).getTime()) / 60_000
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { timeZone: 'Europe/Bucharest', hour: '2-digit', minute: '2-digit' })
const stage = (id: string) => (id === 'stage-main' ? 'scena mare' : 'scena 2')

export async function GET(req: Request) {
  const u = new URL(req.url)
  const lng = Number(u.searchParams.get('lng')), lat = Number(u.searchParams.get('lat'))
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return bad('lipsesc lng și lat')
  const position: LngLat = { lng, lat }
  try {
    const now = await simNow()
    const [s, lu, tr] = await Promise.all([
      loadStare(now),
      db.from('lineup').select('*').order('starts_at'),
      db.from('transport').select('departs_at,mode,destination').eq('destination', 'gara').order('departs_at', { ascending: false }).limit(1),
    ])
    const sets = (lu.data ?? []) as Lineup[]
    const live = sets.find((l) => l.starts_at <= now && l.ends_at > now) ?? null
    const next = sets.find((l) => l.starts_at > now) ?? null

    // Pulsul: media cozilor la baruri + mâncare, raportată la 20 min = „plin”.
    const typeOf = new Map(s.places.map((p) => [p.id, p.type]))
    const qs = s.queues.filter((q) => ['bar', 'food'].includes(typeOf.get(q.place_id) ?? ''))
    const avg = (f: (q: (typeof qs)[number]) => number) => (qs.length ? qs.reduce((a, q) => a + f(q), 0) / qs.length : 0)
    const nowAvg = avg((q) => q.wait_min), soonAvg = avg((q) => q.wait_min_15)
    const level = Math.min(1, nowAvg / 20)
    const pulse: AcasaResponse['pulse'] = {
      level: Math.round(level * 100) / 100,
      label: level < 0.25 ? 'liniștit' : level < 0.5 ? 'animat' : level < 0.8 ? 'aglomerat' : 'plin',
      trend: soonAvg > nowAvg * 1.15 + 0.5 ? 'up' : soonAvg < nowAvg * 0.85 - 0.5 ? 'down' : 'flat',
    }

    const quick = QUICK.map(({ kind, label, req: r }) => {
      const option = fastest({ position, now, ...r } as Cerere, s)[0] ?? null
      const q = option ? s.queues.find((x) => x.place_id === option.place_id) : undefined
      return { kind, label, option, wait_in_15: q ? Math.round(q.wait_min_15) : null }
    })

    // Sfatul: primul care se potrivește, în ordinea asta.
    let tip: AcasaResponse['tip'] = null
    const rising = quick.filter((x) => x.option && x.wait_in_15 != null && x.wait_in_15 - x.option.queue_min >= 3)
      .sort((a, b) => (b.wait_in_15! - b.option!.queue_min) - (a.wait_in_15! - a.option!.queue_min))[0]
    if (live && min(live.ends_at, now) <= 25 && min(live.ends_at, now) > 0) {
      const d = quick[0].option
      tip = { kind: 'drink', title: 'Ia-ți de băut acum', body: `${live.artist} termină în ${Math.round(min(live.ends_at, now))} min și toată lumea pleacă spre bar.${d ? ` Acum ${d.name} îți ia ${Math.round(d.total_min)} min.` : ''}` }
    } else if (rising) {
      tip = { kind: rising.kind, title: `${rising.label}: mergi acum`, body: `La ${rising.option!.name} coada e ${Math.round(rising.option!.queue_min)} min acum și urcă la ~${rising.wait_in_15} min în sfertul următor.` }
    } else if (next && min(next.starts_at, now) <= 30) {
      tip = { title: `${next.artist} urcă la ${hhmm(next.starts_at)}`, body: `Pe ${stage(next.stage_id)}. Pleacă cu 10 minute înainte ca să prinzi loc bun.` }
    } else if (pulse.label === 'liniștit' || pulse.label === 'animat') {
      tip = { kind: 'food', title: 'Cozile sunt mici', body: 'Momentul bun pentru mâncare, înainte de următorul val.' }
    }

    const lr = (tr.data ?? [])[0] as Pick<Transport, 'departs_at' | 'mode' | 'destination'> | undefined
    return json({ now, live, next, pulse, quick, tip, last_ride: lr && lr.departs_at > now ? lr : null } satisfies AcasaResponse)
  } catch (e) {
    console.error('acasa', e)
    return bad((e as Error).message, 500)
  }
}
