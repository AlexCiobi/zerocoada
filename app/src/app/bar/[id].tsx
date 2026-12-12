import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { MenuItem, Order, User } from '../../../../shared/types';
import { Glass } from '@/components/v4/Glass';
import { Mark } from '@/components/v4/Mark';
import { fetchMenu, fetchPlaceName, hhmm, subscribeOrders } from '@/lib/orders';
import { supabase } from '@/lib/supabase';
import { v4, v4fonts } from '@/theme';

/** Ecranul barmanilor (web, laptop la bar): comenzile locului, „Pregătită” / „Predată”, stocul. */
export default function BarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const placeId = String(id ?? '');
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [name, setName] = useState<string>(placeId);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [users, setUsers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const busy = useRef(new Set<string>()); // o acțiune pe rând pentru fiecare comandă / produs
  const [, force] = useState(0);

  const load = useCallback(async () => {
    if (!supabase) {
      setError('Ecranul nu e conectat la bază (lipsesc cheile Supabase).');
      return;
    }
    try {
      const { data, error: e } = await supabase.from('orders').select('*').eq('place_id', placeId).in('status', ['new', 'ready']).order('created_at', { ascending: true });
      if (e) throw new Error(e.message);
      const list = (data ?? []) as Order[];
      const uids = [...new Set(list.map((o) => o.user_id))];
      const [m, u] = await Promise.all([
        fetchMenu(placeId),
        uids.length ? supabase.from('users').select('id,name').in('id', uids) : Promise.resolve({ data: [] }),
      ]);
      setMenu(m);
      setUsers(Object.fromEntries(((u.data ?? []) as Pick<User, 'id' | 'name'>[]).map((x) => [x.id, x.name])));
      setOrders(list);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [placeId]);

  useEffect(() => {
    if (!placeId) return;
    fetchPlaceName(placeId).then(setName).catch(() => {});
    load();
    const offOrders = subscribeOrders(`place_id=eq.${placeId}`, load, (s) => {
      setLive(s === 'SUBSCRIBED');
      if (s === 'SUBSCRIBED') load();
    });
    let offMenu = () => {};
    if (supabase) {
      const sb = supabase;
      const ch = sb
        .channel(`bar-menu:${placeId}:${Math.random().toString(36).slice(2, 7)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items', filter: `place_id=eq.${placeId}` }, () => load())
        .subscribe();
      offMenu = () => sb.removeChannel(ch);
    }
    return () => {
      offOrders();
      offMenu();
    };
  }, [placeId, load]);

  const run = async (key: string, fn: () => Promise<{ error: { message: string } | null }>) => {
    if (busy.current.has(key)) return;
    busy.current.add(key);
    force((n) => n + 1);
    try {
      const { error: e } = await fn();
      if (e) setError(e.message);
      await load();
    } finally {
      busy.current.delete(key);
      force((n) => n + 1);
    }
  };
  const setStatus = (o: Order, status: Order['status']) => run(o.id, async () => await supabase!.from('orders').update({ status }).eq('id', o.id));
  const setStock = (m: MenuItem, in_stock: boolean) => run(m.id, async () => await supabase!.from('menu_items').update({ in_stock }).eq('id', m.id));

  const menuName = (mid: string) => menu.find((m) => m.id === mid)?.name ?? mid;
  const fresh = orders?.filter((o) => o.status === 'new') ?? [];
  const ready = orders?.filter((o) => o.status === 'ready') ?? [];

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.head}>
          <View style={styles.logo}>
            <Mark size={24} color={v4.onAccent} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.kicker}>
              ECRANUL BARMANILOR <Text style={{ color: v4.accent }}>/</Text> {live ? 'LIVE' : 'SE CONECTEAZĂ…'}
            </Text>
            <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
              {name}
            </Text>
          </View>
          <View style={styles.counts}>
            <Count n={fresh.length} label="DE PREGĂTIT" strong />
            <Count n={ready.length} label="DE PREDAT" />
          </View>
        </View>

        {error ? (
          <Glass style={styles.err} edge="rgba(245,154,176,0.5)">
            <Ionicons name="cloud-offline" size={20} color={v4.bad} />
            <Text style={styles.errText}>{error}</Text>
            <Pressable onPress={load} accessibilityRole="button" style={styles.errBtn}>
              <Text style={styles.errBtnText}>Reîncarcă</Text>
            </Pressable>
          </Glass>
        ) : null}

        <View style={[styles.cols, wide && { flexDirection: 'row' }]}>
          <View style={{ flex: wide ? 3 : undefined, gap: 12 }}>
            {!orders ? (
              <View style={styles.center}>
                <ActivityIndicator color={v4.accent} />
                <Text style={styles.muted}>Încărcăm comenzile…</Text>
              </View>
            ) : orders.length === 0 ? (
              <Glass style={styles.empty}>
                <Text style={styles.emptyTitle}>Nicio comandă acum</Text>
                <Text style={styles.muted}>Comenzile noi apar aici singure, fără refresh.</Text>
              </Glass>
            ) : (
              <View style={styles.grid}>
                {[...fresh, ...ready].map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    client={users[o.user_id] ?? 'Client'}
                    menuName={menuName}
                    busy={busy.current.has(o.id)}
                    wide={wide}
                    onReady={() => setStatus(o, 'ready')}
                    onPicked={() => setStatus(o, 'picked')}
                  />
                ))}
              </View>
            )}
          </View>

          <View style={{ flex: wide ? 1.2 : undefined }}>
            <Text style={styles.sect}>Stoc</Text>
            <Glass style={styles.stock}>
              {menu.map((m, i) => (
                <View key={m.id} style={[styles.stockRow, i > 0 && styles.sep]}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.stockName, !m.in_stock && { color: v4.text3 }]}>{m.name}</Text>
                    <Text style={[styles.stockState, { color: m.in_stock ? v4.ok : v4.bad }]}>{m.in_stock ? 'Disponibil' : 'Epuizat'}</Text>
                  </View>
                  <Pressable
                    onPress={() => setStock(m, !m.in_stock)}
                    disabled={busy.current.has(m.id)}
                    accessibilityRole="button"
                    accessibilityLabel={m.in_stock ? `Marchează ${m.name} ca epuizat` : `Marchează ${m.name} ca disponibil`}
                    style={[styles.stockBtn, !m.in_stock && styles.stockBtnBack]}>
                    <Text style={[styles.stockBtnText, !m.in_stock && { color: v4.onAccent }]}>{m.in_stock ? 'Epuizat' : 'Din nou disponibil'}</Text>
                  </Pressable>
                </View>
              ))}
              {menu.length === 0 ? <Text style={[styles.muted, { padding: 16 }]}>Fără produse în meniu.</Text> : null}
            </Glass>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Count({ n, label, strong }: { n: number; label: string; strong?: boolean }) {
  return (
    <View style={styles.count} accessible accessibilityLabel={`${n} ${label.toLowerCase()}`}>
      <Text style={[styles.countN, strong && { color: v4.accent }]}>{n}</Text>
      <Text style={styles.countL}>{label}</Text>
    </View>
  );
}

function OrderCard(props: {
  order: Order;
  client: string;
  menuName: (id: string) => string;
  busy: boolean;
  wide: boolean;
  onReady: () => void;
  onPicked: () => void;
}) {
  const { order: o, client, menuName, busy, wide } = props;
  const isNew = o.status === 'new';
  return (
    <Glass style={[styles.card, wide && styles.cardWide, !isNew && styles.cardReady]} edge={isNew ? 'rgba(201,187,255,0.55)' : v4.glassEdge}>
      <View style={styles.cardTop}>
        <View style={[styles.chip, isNew ? styles.chipNew : styles.chipReady]}>
          <Text style={[styles.chipText, isNew && { color: v4.onAccent }]}>{isNew ? 'DE PREGĂTIT' : 'PREGĂTITĂ · DE PREDAT'}</Text>
        </View>
        {o.pickup_at ? <Text style={styles.eta}>estimat {hhmm(o.pickup_at)}</Text> : null}
      </View>
      {/* Produsele și cantitățile: cel mai mare text, ca să se scaneze rapid. */}
      <View style={{ gap: 4, marginTop: 12 }}>
        {o.items.map((i) => (
          <Text key={i.menu_item_id} style={styles.line}>
            <Text style={styles.lineQty}>{i.qty} ×</Text> {menuName(i.menu_item_id)}
          </Text>
        ))}
      </View>
      <Text style={styles.client} numberOfLines={1}>
        pentru <Text style={{ color: v4.text }}>{client}</Text> · {Number(o.total_lei)} lei
      </Text>
      {isNew ? (
        <Pressable onPress={props.onReady} disabled={busy} accessibilityRole="button" accessibilityLabel={`Pregătită, comanda pentru ${client}`} style={[styles.bigBtn, busy && { opacity: 0.5 }]}>
          <Ionicons name="checkmark" size={24} color={v4.onAccent} />
          <Text style={styles.bigBtnText}>Pregătită</Text>
        </Pressable>
      ) : (
        <Pressable onPress={props.onPicked} disabled={busy} accessibilityRole="button" accessibilityLabel={`Predată, comanda pentru ${client}`} style={[styles.bigBtn, styles.bigBtnSec, busy && { opacity: 0.5 }]}>
          <Ionicons name="hand-left-outline" size={22} color={v4.text} />
          <Text style={[styles.bigBtnText, { color: v4.text }]}>Predată</Text>
        </Pressable>
      )}
    </Glass>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v4.ink },
  page: { padding: 20, gap: 16, width: '100%', maxWidth: 1400, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  logo: { width: 52, height: 52, borderRadius: 26, backgroundColor: v4.accent, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontFamily: v4fonts.bold, fontSize: 13, letterSpacing: 0.6, color: v4.text2 },
  title: { fontFamily: v4fonts.display, fontSize: 44, lineHeight: 50, letterSpacing: -1.8, color: v4.text },
  counts: { flexDirection: 'row', gap: 18 },
  count: { alignItems: 'flex-end' },
  countN: { fontFamily: v4fonts.display, fontSize: 44, lineHeight: 46, color: v4.text },
  countL: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.5, color: v4.text2 },
  err: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, padding: 14 },
  errText: { flex: 1, fontFamily: v4fonts.medium, fontSize: 14, color: v4.text },
  errBtn: { paddingHorizontal: 14, height: 40, borderRadius: 999, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  errBtnText: { fontFamily: v4fonts.bold, fontSize: 14, color: v4.text },
  cols: { gap: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  center: { alignItems: 'center', gap: 10, paddingVertical: 40 },
  muted: { fontFamily: v4fonts.body, fontSize: 15, color: v4.text2, textAlign: 'center' },
  empty: { borderRadius: 28, padding: 28, alignItems: 'center', gap: 6 },
  emptyTitle: { fontFamily: v4fonts.display, fontSize: 28, color: v4.text },
  card: { borderRadius: 28, padding: 18, width: '100%' },
  cardWide: { width: '48.8%', minWidth: 300, flexGrow: 1 },
  cardReady: { opacity: 0.92 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  chipNew: { backgroundColor: v4.accent },
  chipReady: { backgroundColor: 'rgba(126,232,181,0.16)', borderWidth: 1, borderColor: 'rgba(126,232,181,0.5)' },
  chipText: { fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.5, color: v4.ok },
  eta: { fontFamily: v4fonts.medium, fontSize: 15, color: v4.text2 },
  line: { fontFamily: v4fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.8, color: v4.text },
  lineQty: { color: v4.accent },
  client: { fontFamily: v4fonts.medium, fontSize: 15, color: v4.text2, marginTop: 10 },
  bigBtn: { height: 72, borderRadius: 999, marginTop: 16, backgroundColor: v4.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  bigBtnSec: { backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: v4.glassEdge },
  bigBtnText: { fontFamily: v4fonts.bold, fontSize: 22, color: v4.onAccent },
  sect: { fontFamily: v4fonts.display, fontSize: 26, color: v4.text, marginBottom: 10 },
  stock: { borderRadius: 24 },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  sep: { borderTopWidth: 1, borderTopColor: v4.glassEdge },
  stockName: { fontFamily: v4fonts.bold, fontSize: 17, color: v4.text },
  stockState: { fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.4, marginTop: 2 },
  stockBtn: { height: 44, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center', backgroundColor: 'rgba(245,154,176,0.14)', borderWidth: 1, borderColor: 'rgba(245,154,176,0.45)' },
  stockBtnBack: { backgroundColor: v4.accent, borderColor: v4.accent },
  stockBtnText: { fontFamily: v4fonts.bold, fontSize: 14, color: v4.bad },
});
