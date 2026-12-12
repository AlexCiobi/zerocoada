import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { BarDemand, MenuItem } from '../../../../shared/types';
import { Glass } from '@/components/v4/Glass';
import { Mark } from '@/components/v4/Mark';
import { countPeople, countProduct, fetchBarDemand, fetchMenu, fetchPlaceName, subscribeSignals } from '@/lib/demand';
import { supabase } from '@/lib/supabase';
import { v4, v4fonts } from '@/theme';

/** Ecranul barmanilor (web, laptop la bar): cererea din ultimele 5 minute pe produs și stocul. */
export default function BarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const placeId = String(id ?? '');
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [name, setName] = useState<string>(placeId);
  const [demand, setDemand] = useState<BarDemand[] | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const busy = useRef(new Set<string>()); // o acțiune pe rând pentru fiecare produs
  const [, force] = useState(0);

  const load = useCallback(async () => {
    if (!supabase) {
      setError('Ecranul nu e conectat la bază (lipsesc cheile Supabase).');
      return;
    }
    try {
      const [d, m] = await Promise.all([fetchBarDemand(placeId), fetchMenu(placeId)]);
      setMenu(m);
      setDemand(d.sort((a, b) => b.qty - a.qty));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [placeId]);

  useEffect(() => {
    if (!placeId) return;
    fetchPlaceName(placeId).then(setName).catch(() => {});
    load();
    // bar_demand_5m nu are realtime: ascultăm demand_signals, plus o recitire la 10 s ca semnalele expirate să dispară singure.
    const offSignals = subscribeSignals(`place_id=eq.${placeId}`, load, (s) => {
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
    const tick = setInterval(load, 10_000);
    return () => {
      clearInterval(tick);
      offSignals();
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
  const setStock = (m: MenuItem, in_stock: boolean) => run(m.id, async () => await supabase!.from('menu_items').update({ in_stock }).eq('id', m.id));

  const menuName = (p: BarDemand['product']) => menu.find((m) => m.product === p)?.name ?? p;
  const pieces = demand?.reduce((a, d) => a + d.qty, 0) ?? 0;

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
            <Count n={pieces} label="BUCĂȚI CERUTE" strong />
            <Count n={demand?.length ?? 0} label="PRODUSE" />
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
            <Text style={styles.sect}>Cerere în ultimele 5 minute</Text>
            {!demand ? (
              <View style={styles.center}>
                <ActivityIndicator color={v4.accent} />
                <Text style={styles.muted}>Încărcăm cererea…</Text>
              </View>
            ) : demand.length === 0 ? (
              <Glass style={styles.empty}>
                <Text style={styles.emptyTitle}>Nicio cerere acum</Text>
                <Text style={styles.muted}>Ce anunță oamenii apare aici singur, fără refresh.</Text>
              </Glass>
            ) : (
              <View style={styles.grid}>
                {demand.map((d) => (
                  <DemandCard key={d.product} d={d} name={menuName(d.product)} wide={wide} soldOut={menu.find((m) => m.product === d.product)?.in_stock === false} />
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

/** Un produs: cantitatea totală și câți oameni o cer (oamenii nu se adună între produse). */
function DemandCard({ d, name, wide, soldOut }: { d: BarDemand; name: string; wide: boolean; soldOut: boolean }) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(d.last_at).getTime()) / 60_000));
  return (
    <Glass style={[styles.card, wide && styles.cardWide]} edge="rgba(201,187,255,0.55)">
      <View style={styles.cardTop}>
        <View style={[styles.chip, styles.chipNew]}>
          <Text style={[styles.chipText, { color: v4.onAccent }]}>{name.toUpperCase()}</Text>
        </View>
        <Text style={styles.eta}>{mins === 0 ? 'acum' : `acum ${mins} min`}</Text>
      </View>
      <Text style={[styles.line, { marginTop: 12 }]} accessibilityLabel={`${countProduct(d.qty, d.product)}, ${countPeople(d.users)}`}>
        <Text style={styles.lineQty}>{countProduct(d.qty, d.product)}</Text> · {countPeople(d.users)}
      </Text>
      {soldOut ? <Text style={[styles.client, { color: v4.bad }]}>Marcat epuizat: cererile noi pentru el sunt ignorate.</Text> : null}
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
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  chipNew: { backgroundColor: v4.accent },
  chipText: { fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.5, color: v4.ok },
  eta: { fontFamily: v4fonts.medium, fontSize: 15, color: v4.text2 },
  line: { fontFamily: v4fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.8, color: v4.text },
  lineQty: { color: v4.accent },
  client: { fontFamily: v4fonts.medium, fontSize: 15, color: v4.text2, marginTop: 10 },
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
