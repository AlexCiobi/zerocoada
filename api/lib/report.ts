import { db, simNow, addMin } from './db'
import type { ReportRequest, ReportResponse, ReportKind } from '../../shared/types'

const KINDS: ReportKind[] = ['long_queue', 'out_of_stock', 'dirty', 'no_water', 'other']
const TITLE: Record<ReportKind, string> = {
  long_queue: 'Coadă mare', out_of_stock: 'Produse terminate', dirty: 'Murdar', no_water: 'Nu curge apa', other: 'Problemă raportată',
}
const THRESHOLD = 5 // raportări
const WINDOW_MIN = 10 // minute de festival

/** Scrie raportarea și o grupează în alertă (contract, secțiunea 5). Folosit de /api/report și de chat. */
export async function addReport(r: ReportRequest): Promise<ReportResponse> {
  if (!r.place_id || !KINDS.includes(r.kind)) throw new Error('place_id sau kind invalid')
  const now = await simNow()

  const { data: rep, error } = await db.from('reports')
    .insert({ user_id: r.user_id ?? null, place_id: r.place_id, kind: r.kind, text: r.text ?? null, created_at: now })
    .select('id').single()
  if (error) throw new Error(error.message)

  const { count } = await db.from('reports').select('id', { count: 'exact', head: true })
    .eq('place_id', r.place_id).eq('kind', r.kind).gte('created_at', addMin(now, -WINDOW_MIN))
  if ((count ?? 0) < THRESHOLD) return { ok: true }

  // Cel mult o alertă deschisă pe loc + tip: o creștem dacă există, altfel o creăm.
  const { data: open } = await db.from('alerts').select('id,count')
    .eq('place_id', r.place_id).eq('kind', r.kind).neq('status', 'closed').limit(1).maybeSingle()
  let alertId: string
  if (open) {
    alertId = open.id
    await db.from('alerts').update({ count: Math.max(open.count + 1, count ?? 0) }).eq('id', alertId)
  } else {
    const { data: a, error: e2 } = await db.from('alerts').insert({
      kind: r.kind, place_id: r.place_id, title: `${TITLE[r.kind]} la ${r.place_id}`,
      detail: r.text ?? `${count} raportări în ultimele ${WINDOW_MIN} minute`, count, created_at: now,
    }).select('id').single()
    if (e2) throw new Error(e2.message)
    alertId = a.id
  }
  await db.from('reports').update({ alert_id: alertId }).eq('id', rep.id)
  return { ok: true, alert_id: alertId }
}
