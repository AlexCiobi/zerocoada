import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { MenuItem, Order } from '../../../../shared/types';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Backdrop } from '@/components/v4/Backdrop';
import { Glass } from '@/components/v4/Glass';
import { TopBar } from '@/components/v4/TopBar';
import { useHeaderBottom, useTabBarSpace } from '@/lib/layout';
import { sendToMap } from '@/lib/map';
import { setMapLayout } from '@/lib/mapLayout';
import {
  type Cart,
  fetchMenu,
  fetchMenuNames,
  fetchMyOrders,
  fetchPlaceName,
  fetchPlaceNames,
  hhmm,
  newOrderId,
  NoClockError,
  OutOfStockError,
  submitOrder,
  subscribeOrders,
} from '@/lib/orders';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { v4, v4fonts } from '@/theme';

const PHOTO = require('../../../assets/images/crowd-confetti.jpg');
const CART_BAR = 68;

export default function OrdersTab() {
  const { place } = useLocalSearchParams<{ place?: string }>();
  return (
    <View style={styles.screen}>
      <Backdrop source={PHOTO} />
      <TopBar right="clock" />
      {place ? <MenuView key={place} placeId={place} /> : <MyOrders />}
    </View>
  );
}

// ---------------------------------------------------------------- meniul unui loc
type Notice = { kind: 'stock'; names: string[] } | { kind: 'clock' } | { kind: 'error'; message: string } | null;

function MenuView({ placeId }: { placeId: string }) {
  const { user } = useUser();
  const headerBottom = useHeaderBottom();
  const tabSpace = useTabBarSpace();
  const [name, setName] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>({});
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const inFlight = useRef(false);
  const orderId = useRef(newOrderId()); // același ID la reîncercări: o singură comandă în orders

  const load = useCallback(async () => {
    try {
      setLoadError(null);
      const [n, m] = await Promise.all([fetchPlaceName(placeId), fetchMenu(placeId)]);
      setName(n);
      setMenu(m);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e));
    }
  }, [placeId]);
  useEffect(() => {
    load();
    // Stocul se schimbă live (barmanul marchează „Epuizat”): reîncărcăm meniul.
    if (!supabase) return;
    const sb = supabase;
    const ch = sb
      .channel(`menu:${placeId}:${Math.random().toString(36).slice(2, 7)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items', filter: `place_id=eq.${placeId}` }, () => load())
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [placeId, load]);

  // Un produs epuizat iese din coș; restul rămâne.
  useEffect(() => {
    if (!menu) return;
    setCart((c) => {
      const out = Object.keys(c).filter((id) => !menu.find((m) => m.id === id)?.in_stock);
      if (!out.length) return c;
      const next = { ...c };
      out.forEach((id) => delete next[id]);
      return next;
    });
  }, [menu]);

  const total = useMemo(() => (menu ?? []).reduce((s, m) => s + Number(m.price_lei) * (cart[m.id] ?? 0), 0), [menu, cart]);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  useEffect(() => {
    setMapLayout({ screenBarSpace: count > 0 ? CART_BAR + 8 : 0 });
    return () => setMapLayout({ screenBarSpace: 0 });
  }, [count]);

  const change = (id: string, d: number) => {
    setNotice(null);
    orderId.current = newOrderId(); // coș nou = comandă nouă
    setCart((c) => {
      const q = Math.max(0, Math.min(20, (c[id] ?? 0) + d));
      const next = { ...c };
      if (q) next[id] = q;
      else delete next[id];
      return next;
    });
  };

  const send = async () => {
    if (inFlight.current || !user || !count) return; // a doua apăsare cât prima e în curs nu trimite nimic
    inFlight.current = true;
    setSending(true);
    setNotice(null);
    try {
      await submitOrder(orderId.current, user.id, placeId, cart);
      setCart({});
      orderId.current = newOrderId();
      router.setParams({ place: undefined }); // trecem la starea comenzii
    } catch (e) {
      if (e instanceof OutOfStockError) {
        // Scoatem doar produsele epuizate; clientul confirmă noua selecție apăsând din nou.
        setCart((c) => {
          const next = { ...c };
          e.items.forEach((i) => delete next[i.id]);
          return next;
        });
        setMenu((m) => m?.map((it) => (e.items.some((g) => g.id === it.id) ? { ...it, in_stock: false } : it)) ?? m);
        setNotice({ kind: 'stock', names: e.items.map((i) => i.name) });
      } else if (e instanceof NoClockError) setNotice({ kind: 'clock' });
      else setNotice({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  };

  return (
    <>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: headerBottom + 16, paddingBottom: tabSpace + CART_BAR + 32 }]} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => router.setParams({ place: undefined })} accessibilityRole="button" accessibilityLabel="Înapoi la comenzile mele" hitSlop={8} style={{ alignSelf: 'flex-start' }}>
          <Glass style={styles.back}>
            <Ionicons name="chevron-back" size={20} color={v4.text} />
            <Text style={styles.backText}>Comenzile mele</Text>
          </Glass>
        </Pressable>
        <Text style={styles.h1} accessibilityRole="header" numberOfLines={2}>
          {name ?? 'Meniu'}
        </Text>
        <Text style={styles.meta}>
          ALEGI ACUM <Text style={styles.slash}>/</Text> RIDICI CÂND E GATA
        </Text>

        {notice ? <NoticeBox notice={notice} /> : null}

        {loadError ? (
          <Glass style={styles.stateBox}>
            <Text style={styles.stateTitle}>Nu am putut încărca meniul</Text>
            <Text style={styles.muted}>{loadError}</Text>
            <PrimaryButton label="Încearcă din nou" onPress={load} />
          </Glass>
        ) : !menu ? (
          <View style={styles.center}>
            <ActivityIndicator color={v4.accent} />
            <Text style={styles.muted}>Încărcăm meniul…</Text>
          </View>
        ) : menu.length === 0 ? (
          <Glass style={styles.stateBox}>
            <Text style={styles.stateTitle}>Meniul nu e disponibil acum</Text>
          </Glass>
        ) : (
          <Glass style={styles.list}>
            {menu.map((m, i) => {
              const q = cart[m.id] ?? 0;
              return (
                <View key={m.id} style={[styles.item, i > 0 && styles.itemSep, !m.in_stock && { opacity: 0.55 }]}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.itemName}>{m.name}</Text>
                    <View style={styles.itemMetaRow}>
                      <Text style={styles.itemMeta}>
                        {Number(m.price_lei)} lei · se prepară în ~{Math.max(1, Math.round(m.prep_sec / 60))} min
                      </Text>
                      {!m.in_stock ? (
                        <View style={styles.soldOut}>
                          <Text style={styles.soldOutText}>Epuizat</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  {m.in_stock ? (
                    <View style={styles.stepper}>
                      {q > 0 ? (
                        <>
                          <Pressable onPress={() => change(m.id, -1)} accessibilityRole="button" accessibilityLabel={`Scoate un ${m.name}`} style={styles.stepBtn}>
                            <Ionicons name="remove" size={18} color={v4.text} />
                          </Pressable>
                          <Text style={styles.qty} accessibilityLabel={`${q} în coș`}>
                            {q}
                          </Text>
                        </>
                      ) : null}
                      <Pressable onPress={() => change(m.id, 1)} accessibilityRole="button" accessibilityLabel={`Adaugă ${m.name}`} style={[styles.stepBtn, styles.stepAdd]}>
                        <Ionicons name="add" size={20} color={v4.onAccent} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </Glass>
        )}
      </ScrollView>

      {count > 0 ? (
        <View style={[styles.cartWrap, { bottom: tabSpace + 8 }]} pointerEvents="box-none">
          <Glass style={styles.cartBar}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.cartCount}>{count === 1 ? '1 produs' : `${count} produse`}</Text>
              <Text style={styles.cartTotal}>{total} lei</Text>
            </View>
            <PrimaryButton
              label={sending ? 'Se trimite…' : notice?.kind === 'error' || notice?.kind === 'clock' ? 'Încearcă din nou' : 'Pregătește comanda'}
              onPress={send}
              disabled={sending}
              accessibilityLabel={`Pregătește comanda, ${total} lei`}
            />
          </Glass>
        </View>
      ) : null}
    </>
  );
}

function NoticeBox({ notice }: { notice: NonNullable<Notice> }) {
  const text =
    notice.kind === 'stock'
      ? `${notice.names.join(', ')} s-a epuizat între timp. L-am scos din coș; restul e păstrat. Verifică selecția și apasă din nou.`
      : notice.kind === 'clock'
        ? 'Nu avem acum ora festivalului, deci nu putem estima când e gata. Comanda nu a fost trimisă. Încearcă din nou.'
        : `Comanda nu a plecat (${notice.message}). Coșul e păstrat: încearcă din nou.`;
  return (
    <Glass style={styles.notice} edge="rgba(245,154,176,0.5)">
      <Ionicons name={notice.kind === 'stock' ? 'alert-circle' : 'cloud-offline'} size={20} color={v4.bad} />
      <Text style={styles.noticeText} accessibilityLiveRegion="polite">
        {text}
      </Text>
    </Glass>
  );
}

// ---------------------------------------------------------------- comenzile mele (live)
const STEPS: { status: Order['status']; label: string }[] = [
  { status: 'new', label: 'Trimisă' },
  { status: 'ready', label: 'Pregătită' },
  { status: 'picked', label: 'Predată' },
];

function MyOrders() {
  const { user } = useUser();
  const headerBottom = useHeaderBottom();
  const tabSpace = useTabBarSpace();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [names, setNames] = useState<Record<string, { name: string; price_lei: number }>>({});
  const [places, setPlaces] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const list = await fetchMyOrders(user.id);
      const ids = [...new Set(list.flatMap((o) => o.items.map((i) => i.menu_item_id)))];
      const [n, p] = await Promise.all([fetchMenuNames(ids), fetchPlaceNames([...new Set(list.map((o) => o.place_id))])]);
      setNames(n);
      setPlaces(p);
      setOrders(list);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [user]);

  useEffect(() => {
    load();
    if (!user) return;
    // Barmanul schimbă starea: o vedem fără refresh. La reconectare reîncărcăm (nu pierdem schimbări).
    return subscribeOrders(`user_id=eq.${user.id}`, load, (s) => s === 'SUBSCRIBED' && load());
  }, [user, load]);

  const active = orders?.find((o) => o.status !== 'picked') ?? null;
  const rest = orders?.filter((o) => o !== active) ?? [];

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: headerBottom + 28, paddingBottom: tabSpace + 84 }]} showsVerticalScrollIndicator={false}>
      {!orders && !error ? (
        <View style={styles.center}>
          <ActivityIndicator color={v4.accent} />
          <Text style={styles.muted}>Încărcăm comenzile…</Text>
        </View>
      ) : error && !orders ? (
        <>
          <Text style={styles.h1}>Comenzi</Text>
          <Glass style={styles.stateBox}>
            <Text style={styles.stateTitle}>Nu am putut încărca comenzile</Text>
            <Text style={styles.muted}>{error}</Text>
            <PrimaryButton label="Încearcă din nou" onPress={load} />
          </Glass>
        </>
      ) : !active && rest.length === 0 ? (
        <>
          <Text style={styles.h1} accessibilityRole="header">
            Comanzi aici.{'\n'}
            <Text style={{ color: v4.accent }}>Ridici direct.</Text>
          </Text>
          <Text style={[styles.muted, { textAlign: 'left', marginTop: 12 }]}>Alege un bar pe hartă, apasă „Comandă” și ți-l pregătim cât ești pe drum.</Text>
          <PrimaryButton label="Deschide harta" icon="map" onPress={() => router.navigate('/harta')} style={{ marginTop: 18, alignSelf: 'flex-start' }} />
        </>
      ) : (
        <>
          {active ? <ActiveOrder order={active} names={names} placeName={places[active.place_id] ?? active.place_id} /> : null}
          {rest.length ? <Text style={styles.sect}>{active ? 'Mai devreme' : 'Comenzile tale'}</Text> : null}
          <View style={{ gap: 8 }}>
            {rest.map((o) => (
              <Glass key={o.id} style={styles.past}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.pastPlace}>{places[o.place_id] ?? o.place_id}</Text>
                  <Text style={styles.itemMeta} numberOfLines={2}>
                    {o.items.map((i) => `${i.qty} × ${names[i.menu_item_id]?.name ?? i.menu_item_id}`).join(', ')}
                  </Text>
                </View>
                <Text style={styles.pastStatus}>{STEPS.find((s) => s.status === o.status)?.label}</Text>
              </Glass>
            ))}
          </View>
          {error ? <Text style={[styles.muted, { marginTop: 10 }]}>Nu am putut actualiza acum. Reîncercăm singuri.</Text> : null}
        </>
      )}
    </ScrollView>
  );
}

function ActiveOrder({ order, names, placeName }: { order: Order; names: Record<string, { name: string; price_lei: number }>; placeName: string }) {
  const ready = order.status === 'ready';
  const idx = STEPS.findIndex((s) => s.status === order.status);
  return (
    <View accessibilityLiveRegion="polite">
      <Text style={styles.meta}>
        COMANDA TA <Text style={styles.slash}>/</Text> {placeName.toUpperCase()}
      </Text>
      <Text style={styles.h1} accessibilityRole="header">
        {ready ? 'E gata.' : 'Se pregătește.'}
        {'\n'}
        <Text style={{ color: v4.accent }}>{ready ? 'Vino s-o iei.' : 'Tu nu stai.'}</Text>
      </Text>

      {/* Starea: informația principală. Vine doar de la barman, nu din trecerea timpului. */}
      <View style={[styles.status, ready && styles.statusReady]} accessible accessibilityLabel={`Starea comenzii: ${STEPS[idx]?.label}`}>
        <Text style={[styles.statusLabel, ready && { color: v4.onAccent, opacity: 0.7 }]}>STAREA COMENZII</Text>
        <Text style={[styles.statusValue, ready && { color: v4.onAccent }]}>{ready ? 'Pregătită' : 'În pregătire'}</Text>
        <View style={styles.steps}>
          {STEPS.map((s, i) => (
            <View key={s.status} style={{ flex: 1 }}>
              <View style={[styles.stepBar, i <= idx && styles.stepBarOn, ready && { backgroundColor: i <= idx ? v4.onAccent : 'rgba(20,15,51,0.18)' }]} />
              <Text style={[styles.stepText, i <= idx && styles.stepTextOn, ready && { color: v4.onAccent, opacity: i <= idx ? 1 : 0.5 }]}>{s.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Ora estimată: separată de stare, cu altă formă. */}
      {order.pickup_at ? (
        <Glass style={styles.eta}>
          <Ionicons name="time-outline" size={20} color={v4.text2} />
          <Text style={styles.etaText}>
            Estimat pentru <Text style={styles.etaTime}>{hhmm(order.pickup_at)}</Text>
          </Text>
        </Glass>
      ) : null}

      <Text style={styles.sect}>Ce ai ales</Text>
      <Glass style={styles.list}>
        {order.items.map((i, k) => (
          <View key={i.menu_item_id} style={[styles.item, k > 0 && styles.itemSep]}>
            <Text style={[styles.itemName, { flex: 1 }]}>
              {i.qty} × {names[i.menu_item_id]?.name ?? i.menu_item_id}
            </Text>
            <Text style={styles.itemMeta}>{names[i.menu_item_id] ? `${i.qty * Number(names[i.menu_item_id].price_lei)} lei` : ''}</Text>
          </View>
        ))}
        <View style={[styles.item, styles.itemSep]}>
          <Text style={[styles.itemName, { flex: 1 }]}>Total</Text>
          <Text style={styles.itemName}>{Number(order.total_lei)} lei</Text>
        </View>
      </Glass>
      <PrimaryButton
        label="Arată barul pe hartă"
        icon="navigate"
        variant="secondary"
        onPress={() => {
          sendToMap('focusPlace', { place_id: order.place_id });
          router.navigate('/harta');
        }}
        style={{ marginTop: 12 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v4.ink },
  scroll: { paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  back: { height: 40, borderRadius: 999, paddingLeft: 10, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontFamily: v4fonts.medium, fontSize: 15, color: v4.text },
  h1: { fontFamily: v4fonts.display, fontSize: 50, lineHeight: 55, letterSpacing: -2.25, color: v4.text, marginTop: 14 },
  meta: { fontFamily: v4fonts.bold, fontSize: 13, letterSpacing: 0.5, color: v4.text2, marginTop: 8 },
  slash: { color: v4.accent },
  sect: { fontFamily: v4fonts.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.7, color: v4.text, marginTop: 26, marginBottom: 12, marginHorizontal: 4 },
  center: { alignItems: 'center', gap: 10, paddingVertical: 40 },
  muted: { fontFamily: v4fonts.body, fontSize: 15, lineHeight: 21, color: v4.text2, textAlign: 'center' },
  stateBox: { borderRadius: 28, padding: 20, gap: 10, alignItems: 'center', marginTop: 18 },
  stateTitle: { fontFamily: v4fonts.display, fontSize: 22, color: v4.text, textAlign: 'center' },
  list: { borderRadius: 26, marginTop: 18 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 64 },
  itemSep: { borderTopWidth: 1, borderTopColor: v4.glassEdge },
  itemName: { fontFamily: v4fonts.bold, fontSize: 16, color: v4.text },
  itemMetaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 3 },
  itemMeta: { fontFamily: v4fonts.body, fontSize: 13, color: v4.text2 },
  soldOut: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2, backgroundColor: 'rgba(245,154,176,0.16)', borderWidth: 1, borderColor: 'rgba(245,154,176,0.45)' },
  soldOutText: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.4, color: v4.bad },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: v4.glassEdge },
  stepAdd: { backgroundColor: v4.accent, borderWidth: 0 },
  qty: { fontFamily: v4fonts.display, fontSize: 22, color: v4.text, minWidth: 16, textAlign: 'center' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 22, padding: 14, marginTop: 16 },
  noticeText: { flex: 1, fontFamily: v4fonts.medium, fontSize: 14, lineHeight: 20, color: v4.text },
  cartWrap: { position: 'absolute', left: 12, right: 12, maxWidth: 536, alignSelf: 'center' },
  cartBar: { height: CART_BAR, borderRadius: 999, paddingLeft: 22, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  cartCount: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.5, color: v4.text2 },
  cartTotal: { fontFamily: v4fonts.display, fontSize: 26, lineHeight: 30, letterSpacing: -1, color: v4.text },
  status: { borderRadius: 30, padding: 20, marginTop: 18, backgroundColor: 'rgba(201,187,255,0.14)', borderWidth: 1, borderColor: v4.softEdge },
  statusReady: { backgroundColor: v4.accent, borderColor: v4.accent },
  statusLabel: { fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.6, color: v4.text2 },
  statusValue: { fontFamily: v4fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -2, color: v4.text, marginTop: 4 },
  steps: { flexDirection: 'row', gap: 6, marginTop: 16 },
  stepBar: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)', marginBottom: 6 },
  stepBarOn: { backgroundColor: v4.text },
  stepText: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.4, color: v4.text3 },
  stepTextOn: { color: v4.text },
  eta: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, paddingHorizontal: 18, height: 52, marginTop: 10 },
  etaText: { fontFamily: v4fonts.medium, fontSize: 15, color: v4.text2 },
  etaTime: { fontFamily: v4fonts.bold, color: v4.text },
  past: { borderRadius: 22, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  pastPlace: { fontFamily: v4fonts.bold, fontSize: 15, color: v4.text },
  pastStatus: { fontFamily: v4fonts.bold, fontSize: 13, color: v4.text2 },
});
