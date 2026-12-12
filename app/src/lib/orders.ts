import type { MenuItem, Order, OrderItem, Place } from '../../../shared/types';
import { waitForClock } from './clock';
import { supabase } from './supabase';

export type Cart = Record<string, number>; // menu_item_id -> cantitate

export class OutOfStockError extends Error {
  constructor(public items: Pick<MenuItem, 'id' | 'name'>[]) {
    super(`${items.map((i) => i.name).join(', ')} s-a epuizat între timp`);
  }
}
export class NoClockError extends Error {
  constructor() {
    super('Nu avem ora festivalului acum');
  }
}

function db() {
  if (!supabase) throw new Error('Aplicația nu e conectată la bază (lipsesc cheile Supabase).');
  return supabase;
}

// UUID v4 fără pachet în plus (Hermes nu are crypto.randomUUID).
export function newOrderId(): string {
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Schema cere `code`; îl păstrăm doar intern (nu îl arătăm nici clientului, nici barmanului). */
const internalCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[(Math.random() * 32) | 0]).join('');

export async function fetchPlaceName(placeId: string): Promise<string> {
  const { data } = await db().from('places').select('name').eq('id', placeId).maybeSingle();
  return (data as Pick<Place, 'name'> | null)?.name ?? placeId;
}

/** Tot meniul locului, inclusiv produsele epuizate (rămân vizibile, cu eticheta „Epuizat”). */
export async function fetchMenu(placeId: string): Promise<MenuItem[]> {
  const { data, error } = await db().from('menu_items').select('*').eq('place_id', placeId).order('category').order('price_lei');
  if (error) throw new Error(error.message);
  return (data ?? []) as MenuItem[];
}

/** pickup_at (TASKS-3): ora festivalului + cea mai lungă preparare din coș + 2 min pentru fiecare comandă `new` la același bar. */
async function pickupAt(placeId: string, items: MenuItem[]): Promise<string> {
  const sim = await waitForClock(5000);
  if (!sim) throw new NoClockError();
  const { count, error } = await db().from('orders').select('id', { count: 'exact', head: true }).eq('place_id', placeId).eq('status', 'new');
  if (error) throw new Error(error.message);
  const prepMs = Math.max(0, ...items.map((i) => i.prep_sec)) * 1000;
  return new Date(new Date(sim).getTime() + prepMs + (count ?? 0) * 2 * 60_000).toISOString();
}

/**
 * Trimite comanda. `orderId` vine de la apelant și rămâne același la reîncercări: dacă prima încercare
 * a ajuns în bază dar răspunsul s-a pierdut, a doua primește „există deja” și o tratăm ca reușită.
 * Stocul se reverifică acum (schema are doar in_stock, fără cantități: confirmăm disponibilitatea în acest moment,
 * nu rezervăm nimic).
 */
export async function submitOrder(orderId: string, userId: string, placeId: string, cart: Cart): Promise<Order> {
  const ids = Object.keys(cart).filter((id) => cart[id] > 0);
  if (!ids.length) throw new Error('Coșul e gol');
  const { data, error } = await db().from('menu_items').select('*').in('id', ids);
  if (error) throw new Error(error.message);
  const fresh = (data ?? []) as MenuItem[];
  const gone = ids.map((id) => fresh.find((m) => m.id === id) ?? { id, name: id, in_stock: false }).filter((m) => !m.in_stock);
  if (gone.length) throw new OutOfStockError(gone.map((m) => ({ id: m.id, name: m.name })));

  const items: OrderItem[] = ids.map((id) => ({ menu_item_id: id, qty: cart[id] }));
  const total = fresh.reduce((s, m) => s + Number(m.price_lei) * (cart[m.id] ?? 0), 0);
  const row = {
    id: orderId,
    user_id: userId,
    place_id: placeId,
    items,
    total_lei: total,
    pickup_at: await pickupAt(placeId, fresh),
    status: 'new' as const,
    code: internalCode(),
  };
  const { error: insErr } = await db().from('orders').insert(row);
  if (insErr && insErr.code !== '23505') throw new Error(insErr.message); // 23505 = există deja (reîncercare)
  const { data: saved } = await db().from('orders').select('*').eq('id', orderId).maybeSingle();
  return (saved as Order | null) ?? ({ ...row, created_at: new Date().toISOString() } as Order);
}

export async function fetchMyOrders(userId: string): Promise<Order[]> {
  const { data, error } = await db().from('orders').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(10);
  if (error) throw new Error(error.message);
  return (data ?? []) as Order[];
}

export async function fetchMenuNames(ids: string[]): Promise<Record<string, Pick<MenuItem, 'id' | 'name' | 'price_lei'>>> {
  if (!ids.length) return {};
  const { data } = await db().from('menu_items').select('id,name,price_lei').in('id', ids);
  return Object.fromEntries(((data ?? []) as MenuItem[]).map((m) => [m.id, m]));
}

export async function fetchPlaceNames(ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {};
  const { data } = await db().from('places').select('id,name').in('id', ids);
  return Object.fromEntries(((data ?? []) as Place[]).map((p) => [p.id, p.name]));
}

/** Actualizări live pentru un filtru de pe orders (ex. `user_id=eq.X` sau `place_id=eq.bar-6`). */
export function subscribeOrders(filter: string, onChange: () => void, onStatus?: (s: string) => void): () => void {
  if (!supabase) return () => {};
  const sb = supabase;
  const ch = sb
    .channel(`orders:${filter}:${Math.random().toString(36).slice(2, 7)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter }, () => onChange())
    .subscribe((s) => onStatus?.(s));
  return () => {
    sb.removeChannel(ch);
  };
}

export const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' });
