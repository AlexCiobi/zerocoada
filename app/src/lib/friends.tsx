import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { Friend, Meetup } from '../../../shared/types';
import { meetup as suggestMeetup } from './api';
import { now } from './clock';
import { getLastPosition, onMapMessage, sendToMap } from './map';
import { usePosition } from './position';
import { supabase } from './supabase';
import { useUser } from './user';

// Prieteni pe hartă (CONTRACT §6, §11). Harta desenează tot; aplicația ține datele și le trimite.

const SAVE_EVERY_MS = 10_000;
const SHARING_KEY = 'zerocoada.sharing';
const SHOWN_KEY = 'zerocoada.showFriends';

type Ctx = {
  friends: Friend[];
  meetup: Meetup | null;
  sharing: boolean;
  shown: boolean;
  busy: boolean;
  error: string | null;
  setSharing: (v: boolean) => void;
  setShown: (v: boolean) => void;
  focus: (userId: string) => void;
  meetWith: (friendIds: string[]) => Promise<void>;
  cancelMeetup: () => Promise<void>;
};
const FriendsContext = createContext<Ctx | null>(null);

/** Peste cât timp vă vedeți: drumul cel mai lung, rotunjit în sus la 5 min (ca harta când e singură). */
function meetAt(walkMin: number): string {
  const t = new Date(now()).getTime() + Math.max(walkMin, 5) * 60_000;
  return new Date(Math.ceil(t / 300_000) * 300_000).toISOString();
}

export function FriendsProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const position = usePosition();
  const [ids, setIds] = useState<string[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [meetup, setMeetup] = useState<Meetup | null>(null);
  const [sharing, setSharingState] = useState(true);
  const [shown, setShownState] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idsRef = useRef<string[]>([]);
  idsRef.current = ids;

  useEffect(() => {
    AsyncStorage.multiGet([SHARING_KEY, SHOWN_KEY]).then(([[, sh], [, sw]]) => {
      if (sh != null) setSharingState(sh === '1');
      if (sw != null) setShownState(sw === '1');
    });
  }, []);

  // 1. Prietenii mei: la pornire primești cei 4 prieteni din simulator (add_demo_friends nu dublează).
  const loadIds = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error: e } = await supabase.from('friendships').select('friend_id').eq('user_id', user.id);
    if (e) return setError(e.message);
    setIds(((data ?? []) as { friend_id: string }[]).map((r) => r.friend_id));
  }, [user]);
  useEffect(() => {
    if (!supabase || !user) return;
    const db = supabase;
    db.rpc('add_demo_friends', { p_user: user.id }).then(({ error: e }) => {
      if (e) console.warn('add_demo_friends:', e.message);
      loadIds();
    });
    const ch = db
      .channel(`friendships:${user.id}:${Math.random().toString(36).slice(2, 7)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships', filter: `user_id=eq.${user.id}` }, () => loadIds())
      .subscribe();
    return () => {
      db.removeChannel(ch);
    };
  }, [user, loadIds]);

  // 2a. Pozițiile prietenilor, live. Filtrăm noi pe id (realtime nu știe „in” pe o listă care se schimbă).
  const loadFriends = useCallback(async () => {
    if (!supabase) return;
    const list = idsRef.current;
    if (!list.length) return setFriends([]);
    const { data, error: e } = await supabase.from('friend_positions').select('*').in('user_id', list);
    if (e) return setError(e.message);
    setError(null);
    setFriends(((data ?? []) as Friend[]).sort((a, b) => a.name.localeCompare(b.name, 'ro')));
  }, []);
  useEffect(() => {
    loadFriends();
  }, [ids, loadFriends]);
  useEffect(() => {
    if (!supabase || !user) return;
    const db = supabase;
    const ch = db
      .channel(`friend_positions:${user.id}:${Math.random().toString(36).slice(2, 7)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_positions' }, (p) => {
        const row = (p.new ?? p.old) as Partial<Friend>;
        if (!row.user_id || !idsRef.current.includes(row.user_id)) return;
        if (p.eventType === 'DELETE') setFriends((l) => l.filter((f) => f.user_id !== row.user_id));
        else setFriends((l) => {
          const f = p.new as Friend;
          const i = l.findIndex((x) => x.user_id === f.user_id);
          if (i < 0) return [...l, f].sort((a, b) => a.name.localeCompare(b.name, 'ro'));
          const next = l.slice();
          next[i] = f;
          return next;
        });
      })
      .subscribe((s) => s === 'SUBSCRIBED' && loadFriends()); // după reconectare recitim tot
    return () => {
      db.removeChannel(ch);
    };
  }, [user, loadFriends]);

  const meetupRef = useRef<Meetup | null>(null);
  meetupRef.current = meetup;

  // 2b. Întâlnirea deschisă la care sunt invitat (cea mai nouă).
  const loadMeetup = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error: e } = await supabase.from('meetups').select('*').contains('members', [user.id]).eq('status', 'open').order('created_at', { ascending: false }).limit(1);
    if (e) return console.warn('meetups:', e.message);
    setMeetup(((data ?? []) as Meetup[])[0] ?? null);
  }, [user]);
  useEffect(() => {
    if (!supabase || !user) return;
    const db = supabase;
    loadMeetup();
    const ch = db
      .channel(`meetups:${user.id}:${Math.random().toString(36).slice(2, 7)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meetups' }, (p) => {
        const row = (p.new ?? p.old) as Partial<Meetup>;
        if (row.members?.includes(user.id) || row.id === meetupRef.current?.id) loadMeetup();
      })
      .subscribe((s) => s === 'SUBSCRIBED' && loadMeetup());
    return () => {
      db.removeChannel(ch);
    };
  }, [user, loadMeetup]);

  // Spre hartă: toată lista la fiecare schimbare; la un `ready` nou (hartă reîncărcată) retrimitem tot.
  useEffect(() => {
    sendToMap('setFriends', { friends });
  }, [friends]);
  useEffect(() => {
    sendToMap('setMeetup', { meetup });
  }, [meetup]);
  useEffect(() => {
    sendToMap('showFriends', { visible: shown });
  }, [shown]);
  const latest = useRef({ friends, meetup, shown });
  latest.current = { friends, meetup, shown };
  useEffect(
    () =>
      onMapMessage((msg) => {
        if (msg.type !== 'ready') return;
        sendToMap('setFriends', { friends: latest.current.friends });
        sendToMap('setMeetup', { meetup: latest.current.meetup });
        sendToMap('showFriends', { visible: latest.current.shown });
      }),
    [],
  );

  // 3. Poziția mea în friend_positions: cel mult o dată la 10 s și doar dacă sharing e pornit.
  const lastSave = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!supabase || !user || !position || !sharing) return;
    const db = supabase;
    const save = () => {
      lastSave.current = Date.now();
      db.from('friend_positions')
        .upsert({ user_id: user.id, name: user.name, lng: position.lng, lat: position.lat, sharing: true, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
        .then(({ error: e }) => e && console.warn('friend_positions:', e.message));
    };
    const wait = SAVE_EVERY_MS - (Date.now() - lastSave.current);
    if (timer.current) clearTimeout(timer.current);
    if (wait <= 0) save();
    else timer.current = setTimeout(save, wait);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [position, user, sharing]);

  const setSharing = useCallback(
    (v: boolean) => {
      setSharingState(v);
      AsyncStorage.setItem(SHARING_KEY, v ? '1' : '0');
      if (!supabase || !user) return;
      // Oprit: prietenii nu te mai văd (harta arată doar rândurile cu sharing). Pornit: rândul se scrie la următoarea poziție.
      if (!v) {
        supabase
          .from('friend_positions')
          .upsert({ user_id: user.id, name: user.name, sharing: false, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
          .then(({ error: e }) => e && console.warn('friend_positions sharing:', e.message));
      } else lastSave.current = 0;
    },
    [user],
  );
  const setShown = useCallback((v: boolean) => {
    setShownState(v);
    AsyncStorage.setItem(SHOWN_KEY, v ? '1' : '0');
  }, []);

  const focus = useCallback(
    (userId: string) => {
      if (!shown) setShown(true);
      sendToMap('focusFriend', { user_id: userId });
    },
    [shown, setShown],
  );

  const insertMeetup = useCallback(
    async (m: { members: string[]; place_id: string | null; lng: number; lat: number; at: string }) => {
      if (!supabase || !user) throw new Error('Aplicația nu e conectată la bază.');
      const { data, error: e } = await supabase
        .from('meetups')
        .insert({ created_by: user.id, members: [user.id, ...m.members.filter((x) => x !== user.id)], place_id: m.place_id, lng: m.lng, lat: m.lat, at: m.at, status: 'open' })
        .select()
        .single();
      if (e) throw new Error(e.message);
      setMeetup(data as Meetup); // nu așteptăm realtime-ul ca să apară pinul
    },
    [user],
  );

  // „Ne vedem”: cel mai bun loc îl alege /api/meetup, apoi îl scriem în meetups.
  const meetWith = useCallback(
    async (friendIds: string[]) => {
      const pos = position ?? getLastPosition();
      if (!user || busy) return;
      if (!pos) return setError('Nu știm încă unde ești. Deschide harta o clipă.');
      setBusy(true);
      setError(null);
      try {
        const s = await suggestMeetup({ user_id: user.id, position: pos, friend_ids: friendIds });
        await insertMeetup({ members: friendIds, place_id: s.place_id, lng: s.lng, lat: s.lat, at: meetAt(s.max_walk_min) });
      } catch (e) {
        setError(`Nu am putut stabili întâlnirea (${e instanceof Error ? e.message : String(e)}).`);
      } finally {
        setBusy(false);
      }
    },
    [position, user, busy, insertMeetup],
  );

  const cancelMeetup = useCallback(async () => {
    if (!supabase || !meetup) return;
    const { error: e } = await supabase.from('meetups').update({ status: 'cancelled' }).eq('id', meetup.id);
    if (e) return setError(e.message);
    setMeetup(null);
  }, [meetup]);

  // 5. De la hartă: „Ne vedem” din fișa prietenului și locul ales pe hartă.
  const handlers = useRef({ meetWith, insertMeetup, friends, position });
  handlers.current = { meetWith, insertMeetup, friends, position };
  useEffect(
    () =>
      onMapMessage((msg) => {
        if (msg.type === 'friendAction' && msg.payload.action === 'meet') handlers.current.meetWith([msg.payload.user_id]);
        else if (msg.type === 'meetupPicked') {
          // Locul ales de om: invitați toți prietenii care sunt acum în festival.
          const { friends: fs, position: pos } = handlers.current;
          const members = fs.filter((f) => f.sharing && f.lng != null).map((f) => f.user_id);
          const far = pos ? Math.max(5, Math.round(distM(pos, msg.payload) / 70)) : 15; // ~70 m/min pe jos
          handlers.current
            .insertMeetup({ members, place_id: msg.payload.place_id, lng: msg.payload.lng, lat: msg.payload.lat, at: meetAt(far) })
            .catch((e) => setError(`Nu am putut salva întâlnirea (${e instanceof Error ? e.message : String(e)}).`));
        }
        // friendAction go: harta desenează singură traseul (CONTRACT §11).
      }),
    [],
  );

  return (
    <FriendsContext.Provider value={{ friends, meetup, sharing, shown, busy, error, setSharing, setShown, focus, meetWith, cancelMeetup }}>
      {children}
    </FriendsContext.Provider>
  );
}

/** Distanța în metri (suficient de exactă pe un festival). */
function distM(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
  const k = 111_320;
  const dx = (a.lng - b.lng) * k * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  const dy = (a.lat - b.lat) * k;
  return Math.hypot(dx, dy);
}

export function useFriends(): Ctx {
  const c = useContext(FriendsContext);
  if (!c) throw new Error('useFriends în afara FriendsProvider');
  return c;
}
