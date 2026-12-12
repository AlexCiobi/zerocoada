// GET /api/taxi?dest=constanta&lng=..&lat=.. (CONTRACT §12): Bolt și Uber acum, din cererea simulată.
import { taxiQuotes } from '../../../lib/taxi'
import { getLive } from '../../../lib/live'
import { json } from '../../../lib/db'

export async function GET(req: Request) {
  const u = new URL(req.url)
  const lng = Number(u.searchParams.get('lng')), lat = Number(u.searchParams.get('lat'))
  const pos = Number.isFinite(lng) && Number.isFinite(lat) && lng && lat ? { lng, lat } : undefined
  return json(taxiQuotes(u.searchParams.get('dest') ?? 'constanta', await getLive(), pos))
}
