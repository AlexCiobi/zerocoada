import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Transport, TransportStop } from '../../../../shared/types';
import { Backdrop } from '@/components/v4/Backdrop';
import { Glass } from '@/components/v4/Glass';
import { TopBar } from '@/components/v4/TopBar';
import { fastest } from '@/lib/api';
import { formatTime, useClock } from '@/lib/clock';
import { useTabBarSpace } from '@/lib/layout';
import { sendToMap } from '@/lib/map';
import { usePosition } from '@/lib/position';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { v4, v4fonts } from '@/theme';

const PHOTO = require('../../../assets/images/crowd-stage.jpg');
type IconName = ComponentProps<typeof Ionicons>['name'];
type Mode = Transport['mode'];
type Booking = { code: string; t: Transport };

const MODES: { key: Mode | 'all'; label: string }[] = [
  { key: 'all', label: 'Toate' }, { key: 'train', label: 'Tren' }, { key: 'bus', label: 'Autobuz' }, { key: 'shuttle', label: 'Navetă' },
];
const POPULAR: [string, string][] = [['Constanța', 'Constanța'], ['Mangalia', 'Mangalia'], ['Eforie', 'Eforie'], ['București', 'București'], ['Gară', 'Gara Costinești']];
const ICON: Record<Mode, IconName> = { train: 'train', bus: 'bus', shuttle: 'car' };
// Spre București nu pleacă tren noaptea; navetele de aeroport (Otopeni, Băneasa) sunt cele mai apropiate.
const ALIAS: Record<string, string[]> = { bucuresti: ['bucuresti', 'otopeni', 'baneasa'] };
const MAX_ROWS = 40;

/** Fără diacritice, litere mici: „Eforie” = „eforie”, „București” = „bucuresti”. */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const minutes = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 60_000);

/** Oprirea căutată (sau capătul de linie când nu cauți nimic). null = nu oprește acolo. */
function matchStop(t: Transport, q: string) {
  const stops = t.stops ?? [];
  if (!q) return stops[stops.length - 1] ?? { name: t.destination, slug: '', arrives_at: null };
  const terms = ALIAS[q] ?? [q];
  return stops.find((s) => terms.some((x) => fold(s.name).includes(x))) ?? (terms.some((x) => fold(t.destination).includes(x)) ? stops[stops.length - 1] ?? null : null);
}

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // fără 0/O și 1/I
  return Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}

export default function TransportTab() {
  const { user } = useUser();
  const position = usePosition();
  const { simTime } = useClock();
  const { top } = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const [rows, setRows] = useState<Transport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<Mode | 'all'>('all');
  const [walk, setWalk] = useState<Record<string, number>>({});
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const heroTop = Math.max(top, 14) + 8 + 48 + 28;

  // Plecările, live: simulatorul schimbă expected_load, rezervările schimbă booked.
  useEffect(() => {
    if (!supabase) { setError('Lipsesc cheile Supabase din app/.env'); return; }
    const db = supabase;
    let alive = true;
    db.from('transport').select('*').order('departs_at').then(({ data, error: e }) => {
      if (!alive) return;
      if (e) setError(e.message); else setRows((data ?? []) as Transport[]);
    });
    const ch = db.channel('transport-tab').on('postgres_changes', { event: '*', schema: 'public', table: 'transport' }, (p) => {
      setRows((cur) => {
        if (!cur) return cur;
        if (p.eventType === 'DELETE') return cur.filter((r) => r.id !== (p.old as Transport).id);
        const n = p.new as Transport, i = cur.findIndex((r) => r.id === n.id);
        if (i < 0) return [...cur, n].sort((a, b) => a.departs_at.localeCompare(b.departs_at));
        const next = cur.slice(); next[i] = { ...cur[i], ...n }; return next;
      });
    }).subscribe();
    return () => { alive = false; db.removeChannel(ch); };
  }, []);

  // Minutele de mers până la fiecare stație de plecare (sunt doar câteva), din /api/fastest.
  const placeIds = useMemo(() => [...new Set((rows ?? []).map((r) => r.from_place_id))].sort().join(','), [rows]);
  const hasPos = !!position;
  const posRef = useRef(position); posRef.current = position;
  useEffect(() => {
    const pos = posRef.current;
    if (!user || !pos || !placeIds) return;
    let alive = true;
    Promise.all(placeIds.split(',').map(async (id) => {
      try { const [o] = await fastest({ user_id: user.id, position: pos, place_id: id }); return [id, o?.walk_min] as const; } catch { return [id, undefined] as const; }
    })).then((res) => alive && setWalk(Object.fromEntries(res.filter((r) => r[1] != null).map(([id, m]) => [id, Math.round(m as number)]))));
    return () => { alive = false; };
  }, [user, hasPos, placeIds]);

  const q = fold(query);
  const list = useMemo(() => {
    if (!rows) return [];
    const now = Date.parse(simTime);
    const out = new Map<string, { t: Transport; stop: NonNullable<ReturnType<typeof matchStop>>; also: TransportStop[] }>();
    for (const t of rows) {
      if (Date.parse(t.departs_at) < now || (mode !== 'all' && t.mode !== mode)) continue;
      const stop = matchStop(t, q);
      if (!stop) continue;
      // Un tren care oprește în ambele gări din Costinești apare o dată: rămâne gara mai aproape de tine.
      const key = t.mode === 'train' && t.line_no ? t.line_no + t.departs_at.slice(0, 10) : t.id;
      const prev = out.get(key);
      const terms = ALIAS[q] ?? [q];
      const also = q ? (t.stops ?? []).filter((s) => s !== stop && terms.some((x) => fold(s.name).includes(x))) : [];
      if (!prev || (walk[t.from_place_id] ?? 99) < (walk[prev.t.from_place_id] ?? 99)) out.set(key, { t, stop, also });
    }
    return [...out.values()].sort((a, b) => a.t.departs_at.localeCompare(b.t.departs_at));
  }, [rows, simTime, mode, q, walk]);

  // Recomandarea: prima plecare cu locuri la care apuci să ajungi pe jos.
  const rec = useMemo(() => {
    const now = Date.parse(simTime);
    return list.find(({ t }) => t.capacity - t.expected_load > 0 && Date.parse(t.departs_at) >= now + (walk[t.from_place_id] ?? 0) * 60_000) ?? null;
  }, [list, simTime, walk]);

  async function book(t: Transport) {
    if (!supabase || !user || busy) return;
    setBusy(t.id);
    try {
      const code = newCode();
      const { error: e1 } = await supabase.from('transport_bookings').insert({ user_id: user.id, transport_id: t.id, slot_at: t.departs_at, code });
      if (e1) throw e1;
      await supabase.from('transport').update({ booked: t.booked + 1 }).eq('id', t.id);
      setBooking({ code, t });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rezervarea nu a mers');
    } finally {
      setBusy(null);
    }
  }

  const showOnMap = (t: Transport) => { sendToMap('focusPlace', { place_id: t.from_place_id }); router.navigate('/harta'); };
  const shown = list.slice(0, MAX_ROWS);

  return (
    <View style={styles.screen}>
      <Backdrop source={PHOTO} />
      <TopBar right="clock" />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: heroTop, paddingBottom: tabSpace + 16 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.meta}>10–11 IULIE <Text style={styles.slash}>/</Text> TRENURI ȘI AUTOBUZE REALE</Text>
        <Text style={styles.h1} accessibilityRole="header">Pleci acasă{'\n'}<Text style={{ color: v4.accent }}>la timp.</Text></Text>

        <Glass style={styles.field}>
          <Ionicons name="search" size={19} color={v4.text} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Unde mergi? Eforie, Constanța…" placeholderTextColor={v4.text3}
            style={styles.fieldInput} accessibilityLabel="Caută o stație" autoCorrect={false} autoCapitalize="none" />
          {query ? (
            <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Șterge căutarea" hitSlop={10}>
              <Ionicons name="close-circle" size={20} color={v4.text3} />
            </Pressable>
          ) : null}
        </Glass>

        {!query ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {POPULAR.map(([label, value]) => (
              <Pressable key={label} onPress={() => setQuery(value)} accessibilityRole="button">
                <Glass style={styles.chip}><Text style={styles.chipText}>{label}</Text></Glass>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.seg} accessibilityRole="tablist">
          {MODES.map((m) => {
            const on = mode === m.key;
            return (
              <Pressable key={m.key} onPress={() => setMode(m.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.segBtn, on && styles.segOn]}>
                <Text style={[styles.segText, on && { color: v4.onAccent }]}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {booking ? <Ticket b={booking} onClose={() => setBooking(null)} /> : null}

        {error ? <Text style={styles.err}>{error}</Text> : null}
        {!rows && !error ? <ActivityIndicator color={v4.accent} size="large" style={{ marginTop: 40 }} /> : null}
        {rows && !list.length ? (
          <Glass style={styles.emptyBox}>
            <Ionicons name="moon" size={28} color={v4.accent} />
            <Text style={styles.emptyTitle}>{q ? `Nimic spre „${query.trim()}” în noaptea asta` : 'Nu mai sunt plecări în noaptea asta'}</Text>
            <Text style={styles.emptyText}>Încearcă altă stație sau scoate filtrul.</Text>
          </Glass>
        ) : null}

        {rec ? (
          <>
            <Text style={styles.sect}>Recomandat</Text>
            <DepartureCard t={rec.t} stop={rec.stop} also={rec.also} walk={walk[rec.t.from_place_id]} first busy={busy === rec.t.id} onBook={book} onMap={showOnMap} />
          </>
        ) : null}
        {shown.length ? <Text style={styles.sect}>{q ? 'Toate plecările' : 'Următoarele plecări'}</Text> : null}
        {shown.filter((x) => x !== rec).map(({ t, stop, also }) => (
          <DepartureCard key={t.id} t={t} stop={stop} also={also} walk={walk[t.from_place_id]} busy={busy === t.id} onBook={book} onMap={showOnMap} />
        ))}
        {list.length > MAX_ROWS ? <Text style={styles.note}>Încă {list.length - MAX_ROWS} plecări. Caută o stație ca să le vezi.</Text> : null}
        <Text style={styles.note}>Trenuri: mersul oficial 2026–2027 (data.gov.ro). Autobuze: autogari.ro. Navetele festivalului sunt demo. Locurile libere sunt estimate.</Text>
      </ScrollView>
    </View>
  );
}

type CardProps = {
  t: Transport; stop: NonNullable<ReturnType<typeof matchStop>>; also: TransportStop[]; walk?: number; first?: boolean; busy: boolean;
  onBook: (t: Transport) => void; onMap: (t: Transport) => void;
};

const DepartureCard = memo(function DepartureCard({ t, stop, also, walk, first, busy, onBook, onMap }: CardProps) {
  const free = Math.max(0, t.capacity - t.expected_load);
  const load = t.capacity ? Math.min(1, t.expected_load / t.capacity) : 0;
  const level = load < 0.6 ? v4.ok : load < 0.9 ? v4.mid : v4.bad;
  const full = t.booked >= t.capacity;
  const dur = stop.arrives_at ? minutes(t.departs_at, stop.arrives_at) : null;
  return (
    <Glass style={[styles.card, first && { borderColor: v4.accent }]}>
      <View style={styles.row}>
        <Text style={styles.time}>{formatTime(t.departs_at)}</Text>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <View style={styles.lineRow}>
            <Ionicons name={ICON[t.mode]} size={16} color={v4.accent} />
            <Text style={styles.line} numberOfLines={1}>{t.line_no ?? t.destination}</Text>
          </View>
          <Text style={styles.op} numberOfLines={1}>{t.operator ?? ''}{t.is_demo ? ' · demo' : ''}</Text>
        </View>
      </View>

      <Text style={styles.dest} numberOfLines={1}>{stop.name}{stop.arrives_at ? <Text style={styles.arr}>  {formatTime(stop.arrives_at)}</Text> : null}</Text>
      {also.map((s) => (
        <Text key={s.name + s.arrives_at} style={styles.also}>{s.name}{s.arrives_at ? <Text style={styles.arr}>  {formatTime(s.arrives_at)}</Text> : null}</Text>
      ))}
      <Text style={styles.sub} numberOfLines={2}>
        din {t.from_stop ?? 'Costinești'}{walk != null ? ` · ${walk} min pe jos` : ''}{dur != null ? ` · ${dur} min de mers` : ''}
      </Text>

      <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.round(load * 100)}%`, backgroundColor: level }]} /></View>
      <Text style={styles.seats}>{free ? `~${free} locuri libere` : 'Plin'}{t.capacity_estimated !== false ? ' · estimat' : ''}</Text>

      <View style={styles.actions}>
        <Pressable onPress={() => onBook(t)} disabled={full || busy} accessibilityRole="button" accessibilityState={{ disabled: full || busy }}
          style={({ pressed }) => [styles.btn, (full || busy) && { opacity: 0.45 }, pressed && { transform: [{ scale: 0.96 }] }]}>
          {busy ? <ActivityIndicator color={v4.onAccent} /> : <Text style={styles.btnText}>{full ? 'Fără locuri' : 'Rezervă loc'}</Text>}
        </Pressable>
        <Pressable onPress={() => onMap(t)} accessibilityRole="button" accessibilityLabel={`Arată pe hartă ${t.from_stop ?? ''}`}>
          <Glass style={styles.btn2}><Ionicons name="map" size={18} color={v4.text} /><Text style={styles.btn2Text}>Hartă</Text></Glass>
        </Pressable>
      </View>
    </Glass>
  );
});

/** Biletul (INTERFATA.md): lila plin, colțuri 30, cod uriaș. */
function Ticket({ b, onClose }: { b: Booking; onClose: () => void }) {
  return (
    <View style={styles.ticket} accessible accessibilityLabel={`Loc rezervat, cod ${b.code.split('').join(' ')}`}>
      <View style={styles.row}>
        <Text style={styles.tKicker}>LOC REZERVAT</Text>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Ascunde biletul" hitSlop={10}>
          <Ionicons name="close" size={20} color={v4.onAccent} />
        </Pressable>
      </View>
      <Text style={styles.tCode}>{b.code}</Text>
      <View style={styles.tCut}><View style={[styles.notch, { left: -32 }]} /><View style={styles.dash} /><View style={[styles.notch, { right: -32 }]} /></View>
      <Text style={styles.tLine}>{b.t.line_no ?? b.t.destination} · {formatTime(b.t.departs_at)}</Text>
      <Text style={styles.tSub}>din {b.t.from_stop ?? 'Costinești'}. Arată codul la urcare.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v4.ink },
  scroll: { paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  meta: { fontFamily: v4fonts.bold, fontSize: 13, letterSpacing: 0.5, color: v4.text, marginBottom: 10 },
  slash: { color: v4.accent },
  h1: { fontFamily: v4fonts.display, fontSize: 50, lineHeight: 55, letterSpacing: -2.25, color: v4.text },
  field: { marginTop: 22, height: 54, borderRadius: 999, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldInput: { flex: 1, height: '100%', fontFamily: v4fonts.body, fontSize: 16, color: v4.text, outlineStyle: 'none' } as never,
  chips: { gap: 8, paddingTop: 12 },
  chip: { height: 38, borderRadius: 999, paddingHorizontal: 16, justifyContent: 'center' },
  chipText: { fontFamily: v4fonts.bold, fontSize: 14, color: v4.text },
  seg: { flexDirection: 'row', marginTop: 14, padding: 4, borderRadius: 999, backgroundColor: v4.glass, borderWidth: 1, borderColor: v4.glassEdge },
  segBtn: { flex: 1, height: 38, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: v4.accent },
  segText: { fontFamily: v4fonts.bold, fontSize: 14, color: v4.text2 },
  sect: { fontFamily: v4fonts.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.7, color: v4.text, marginTop: 26, marginBottom: 12, marginHorizontal: 4 },
  card: { borderRadius: 28, padding: 18, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  time: { fontFamily: v4fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -2.4, color: v4.text },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  line: { fontFamily: v4fonts.bold, fontSize: 16, color: v4.text, flexShrink: 1 },
  op: { fontFamily: v4fonts.body, fontSize: 13, color: v4.text2, marginTop: 2 },
  dest: { fontFamily: v4fonts.display, fontSize: 24, lineHeight: 28, letterSpacing: -1, color: v4.text, marginTop: 10 },
  arr: { color: v4.accent },
  also: { fontFamily: v4fonts.bold, fontSize: 16, color: v4.text, marginTop: 2 },
  sub: { fontFamily: v4fonts.body, fontSize: 14, lineHeight: 19, color: v4.text2, marginTop: 4 },
  bar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(232,228,255,0.12)', marginTop: 14, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  seats: { fontFamily: v4fonts.medium, fontSize: 13, color: v4.text2, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  btn: { flex: 1, height: 50, borderRadius: 999, backgroundColor: v4.accent, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: v4fonts.bold, fontSize: 16, color: v4.onAccent },
  btn2: { height: 50, borderRadius: 999, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn2Text: { fontFamily: v4fonts.bold, fontSize: 16, color: v4.text },
  emptyBox: { borderRadius: 28, padding: 24, alignItems: 'center', gap: 8, marginTop: 24 },
  emptyTitle: { fontFamily: v4fonts.display, fontSize: 22, lineHeight: 26, color: v4.text, textAlign: 'center' },
  emptyText: { fontFamily: v4fonts.body, fontSize: 15, color: v4.text2, textAlign: 'center' },
  err: { fontFamily: v4fonts.body, fontSize: 13, color: v4.bad, marginTop: 16 },
  note: { fontFamily: v4fonts.body, fontSize: 12, lineHeight: 17, color: v4.text3, marginTop: 14, textAlign: 'center' },
  ticket: { marginTop: 18, borderRadius: 30, padding: 20, backgroundColor: v4.accent, overflow: 'hidden' },
  tKicker: { fontFamily: v4fonts.bold, fontSize: 13, letterSpacing: 0.6, color: v4.onAccent },
  tCode: { fontFamily: v4fonts.display, fontSize: 96, lineHeight: 100, letterSpacing: -5.8, color: v4.onAccent, marginTop: 4 },
  tCut: { height: 24, justifyContent: 'center', marginVertical: 6 },
  dash: { borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(20,15,51,0.35)' },
  notch: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: v4.ink },
  tLine: { fontFamily: v4fonts.display, fontSize: 22, color: v4.onAccent },
  tSub: { fontFamily: v4fonts.body, fontSize: 14, color: v4.onAccent, opacity: 0.75, marginTop: 4 },
});
