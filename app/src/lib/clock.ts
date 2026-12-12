import { useSyncExternalStore } from 'react';

import type { SimState } from '../../../shared/types';
import { supabase } from './supabase';

// Contract §1: ora vine din sim_state.sim_time, nu din ceasul telefonului.
export const FESTIVAL_START = '2027-07-10T20:00:00+03:00';

type ClockState = { simTime: string; live: boolean };

let state: ClockState = { simTime: FESTIVAL_START, live: false };
const listeners = new Set<() => void>();
let started = false;

function set(next: ClockState) {
  state = next;
  listeners.forEach((l) => l());
}

function start() {
  if (started || !supabase) return;
  started = true;
  const db = supabase;
  db.from('sim_state')
    .select('sim_time')
    .eq('id', 1)
    .single()
    .then(({ data, error }) => {
      if (error) console.warn('sim_state:', error.message);
      else if (data) set({ simTime: data.sim_time as string, live: true });
    });
  db.channel('clock')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'sim_state', filter: 'id=eq.1' }, (p) => {
      const row = p.new as Partial<SimState>;
      if (row.sim_time) set({ simTime: row.sim_time, live: true });
    })
    .subscribe();
}

// Doar în dezvoltare: testele pot porni un ceas „live” fără Supabase (nu există în build-ul publicat).
if (__DEV__ && typeof window !== 'undefined') {
  (window as unknown as { __zerocoadaSetSimTime?: (iso: string) => void }).__zerocoadaSetSimTime = (iso) =>
    set({ simTime: iso, live: true });
}

export const isClockLive = () => state.live;

function subscribe(l: () => void) {
  start();
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Ora festivalului, live. `live = false` cât timp lipsește Supabase (rămâne la 20:00). */
export function useClock(): ClockState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** Pentru cod din afara componentelor (de ex. eta la /api/go). */
export function now(): string {
  start();
  return state.simTime;
}

/** Ora festivalului + câteva minute, ca ISO (eta, pickup_at). */
export function etaAfter(minutes: number): string {
  return new Date(new Date(now()).getTime() + minutes * 60_000).toISOString();
}

/** „23:41” în ora României. */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' });
}
