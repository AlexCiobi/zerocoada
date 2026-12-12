import { createClient } from '@supabase/supabase-js'
import type { Stare, Place, MenuItem, Queue, Reservation } from '../../shared/types'
import { FESTIVAL_START } from '../../shared/types'

// Cheia service_role: doar pe server (api/.env.local și setările Vercel). Nu ajunge niciodată în aplicație.
export const db = createClient(process.env.SUPABASE_URL ?? '', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '', {
  auth: { persistSession: false },
})

/** Ora festivalului (sim_state.sim_time), nu ora reală. Contract, secțiunea 1. */
let nowCache: { at: number; v: string } | null = null
export async function simNow(): Promise<string> {
  if (nowCache && Date.now() - nowCache.at < 1000) return nowCache.v
  const v = await simNowDb()
  nowCache = { at: Date.now(), v }
  return v
}
async function simNowDb(): Promise<string> {
  const { data, error } = await db.from('sim_state').select('sim_time').eq('id', 1).maybeSingle()
  if (error || !data) return FESTIVAL_START
  return data.sim_time as string
}

/** Tot ce îi trebuie lui engine.fastest. Rezervările vechi (eta < now) nu mai contează. */
let stareCache: { at: number; now: string; s: Stare } | null = null
export async function loadStare(now: string): Promise<Stare> {
  // 2 secunde de cache pe instanță: la mii de cereri pe secundă, Supabase primește câteva, nu mii.
  if (stareCache && stareCache.now === now && Date.now() - stareCache.at < 2000) return stareCache.s
  const s = await loadStareDb(now)
  stareCache = { at: Date.now(), now, s }
  return s
}

async function loadStareDb(now: string): Promise<Stare> {
  const [places, menu, queues, res] = await Promise.all([
    db.from('places').select('*'),
    db.from('menu_items').select('*'),
    db.from('queues').select('*'),
    db.from('reservations').select('*').gte('eta', now),
  ])
  for (const r of [places, menu, queues, res]) if (r.error) throw new Error(r.error.message)
  return {
    places: (places.data ?? []) as Place[],
    menu_items: (menu.data ?? []) as MenuItem[],
    queues: (queues.data ?? []) as Queue[],
    reservations: (res.data ?? []) as Reservation[],
  }
}

/** Minute adăugate la o oră ISO. */
export const addMin = (iso: string, min: number) => new Date(new Date(iso).getTime() + min * 60_000).toISOString()

export const json = (data: unknown, status = 200) => Response.json(data, { status })
export const bad = (msg: string, status = 400) => Response.json({ error: msg }, { status })
