import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { Optiune } from '../../../shared/types';
import { go } from './api';
import { etaAfter, isClockLive } from './clock';
import { onMapMessage, sendToMap } from './map';
import { useUser } from './user';

export type ActiveRoute = { place_id: string; name: string; walk_min: number; route: Optiune['route'] };

type Ctx = {
  active: ActiveRoute | null;
  /** id-ul locului pentru care „Du-mă acolo” încă lucrează (butonul se oprește). */
  starting: string | null;
  /** Funcția comună: Caută, fișa hărții și chatul („Arată pe hartă”) o folosesc pe aceeași. */
  startRoute: (option: Optiune) => Promise<void>;
  /** „Am ajuns” / X: șterge traseul de pe hartă. */
  endRoute: () => void;
};

const RouteContext = createContext<Ctx | null>(null);

export function RouteProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const [active, setActive] = useState<ActiveRoute | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const inFlight = useRef(false);
  const reserved = useRef<string | null>(null); // locul rezervat deja pentru traseul activ
  const activeRef = useRef<ActiveRoute | null>(null);
  activeRef.current = active;

  // Dacă harta se reîncarcă (nou `ready`), îi retrimitem traseul activ.
  useEffect(
    () =>
      onMapMessage((msg) => {
        const a = activeRef.current;
        if (msg.type === 'ready' && a) sendToMap('showRoute', { place_id: a.place_id, route: a.route });
      }),
    [],
  );

  const startRoute = useCallback(
    async (o: Optiune) => {
      if (inFlight.current) return; // apăsări repetate
      inFlight.current = true;
      setStarting(o.place_id);
      try {
        // Traseul întâi: puntea îl ține la coadă până trimite harta `ready`.
        sendToMap('showRoute', { place_id: o.place_id, route: o.route });
        setActive({ place_id: o.place_id, name: o.name, walk_min: o.walk_min, route: o.route });
        router.navigate('/');

        if (!user || reserved.current === o.place_id) return;
        if (!isClockLive()) {
          // Fără sim_state nu avem ora festivalului: nu trimitem o rezervare cu oră inventată.
          console.warn('/api/go sărit: ceasul festivalului nu e live (lipsește Supabase)');
          return;
        }
        await go({ user_id: user.id, place_id: o.place_id, eta: etaAfter(o.walk_min) });
        reserved.current = o.place_id;
      } catch (e) {
        // Traseul rămâne pe hartă; doar rezervarea a eșuat.
        console.warn('/api/go:', e instanceof Error ? e.message : e);
      } finally {
        inFlight.current = false;
        setStarting(null);
      }
    },
    [user],
  );

  const endRoute = useCallback(() => {
    sendToMap('clearRoute');
    setActive(null);
    reserved.current = null;
  }, []);

  return <RouteContext.Provider value={{ active, starting, startRoute, endRoute }}>{children}</RouteContext.Provider>;
}

export function useRoute(): Ctx {
  const ctx = useContext(RouteContext);
  if (!ctx) throw new Error('useRoute în afara RouteProvider');
  return ctx;
}
