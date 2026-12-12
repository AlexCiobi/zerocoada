import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import type { AcasaResponse, FastestRequest, Optiune } from '../../../../shared/types';
import { Glass } from '@/components/v4/Glass';
import { fetchAcasa } from '@/lib/acasa';
import { fastest } from '@/lib/api';
import { useClock } from '@/lib/clock';
import { usePosition } from '@/lib/position';
import { useRoute } from '@/lib/route';
import { useUser } from '@/lib/user';
import { v4, v4fonts } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
// Ca în prototip (app.html, loadQuick): Bere, Toaletă, Apă gratuită.
const QUICK: { name: string; icon: IconName; req: Pick<FastestRequest, 'products' | 'place_type'> }[] = [
  { name: 'Bere', icon: 'beer', req: { products: ['bere'] } },
  { name: 'Toaletă', icon: 'male-female', req: { place_type: 'wc' } },
  { name: 'Apă gratuită', icon: 'water', req: { place_type: 'water' } },
];
const REFRESH_MS = 30_000;
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' });

/** Foaia de jos de pe Hartă: „Cel mai rapid / lângă tine” (3 plăci, apăsat = traseu) + următorul concert. */
export function MapQuickPanel({ visible, bottom, onHeight }: { visible: boolean; bottom: number; onHeight: (h: number) => void }) {
  const { user } = useUser();
  const position = usePosition();
  const { startRoute, starting } = useRoute();
  const clock = useClock();
  const [best, setBest] = useState<(Optiune | null)[]>([null, null, null]);
  const [acasa, setAcasa] = useState<AcasaResponse | null>(null);
  const y = useRef(new Animated.Value(visible ? 0 : 1)).current;

  useEffect(() => {
    Animated.spring(y, { toValue: visible ? 0 : 1, useNativeDriver: true, speed: 14, bounciness: 2 }).start();
  }, [visible, y]);

  const posRef = useRef(position);
  posRef.current = position;
  const load = useCallback(async () => {
    const pos = posRef.current;
    if (!pos || !user) return;
    const res = await Promise.all(QUICK.map((q) => fastest({ user_id: user.id, position: pos, ...q.req }).then((o) => o[0] ?? null).catch(() => null)));
    setBest(res);
    fetchAcasa(pos).then(setAcasa).catch(() => {});
  }, [user]);
  useEffect(() => {
    if (!position) return;
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [position?.lng, position?.lat, load]); // eslint-disable-line react-hooks/exhaustive-deps

  const [, tick] = useState(0);
  const counting = !!acasa?.next; // fără set următor nu avem ce număra
  useEffect(() => {
    if (!counting) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [counting]);
  const nowMs = new Date(clock.live ? clock.simTime : (acasa?.now ?? clock.simTime)).getTime();
  const show = acasa?.next ?? null;
  const toShow = show ? new Date(show.starts_at).getTime() - nowMs : 0;

  return (
    <Animated.View
      onLayout={(e: LayoutChangeEvent) => onHeight(e.nativeEvent.layout.height)}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      aria-hidden={!visible}
      style={[styles.wrap, { bottom, opacity: y.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, 140] }) }] }]}>
      <Glass style={styles.sheet}>
        <Text style={styles.h3} accessibilityRole="header">
          Cel mai rapid{'\n'}
          <Text style={{ color: v4.accent }}>lângă tine</Text>
        </Text>
        <View style={styles.quick}>
          {QUICK.map((q, i) => {
            const o = best[i];
            return (
              <Pressable
                key={q.name}
                onPress={() => o && startRoute(o)}
                disabled={!o || starting !== null}
                accessibilityRole="button"
                accessibilityLabel={o ? `${q.name}: ${o.name}, ${Math.round(o.total_min)} minute. Du-mă acolo.` : `${q.name}: se calculează`}
                style={({ pressed }) => [styles.qWrap, pressed && { transform: [{ scale: 0.96 }] }]}>
                <View style={styles.q}>
                  <Ionicons name={q.icon} size={20} color={v4.accent} />
                  <View>
                    <View style={styles.minRow}>
                      <Text style={styles.min}>{o ? Math.round(o.total_min) : '–'}</Text>
                      {o ? <Text style={styles.unit}>MIN</Text> : null}
                    </View>
                    <Text style={styles.label} numberOfLines={1}>
                      {o ? o.name : q.name}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
        {/* Rândul concertului e mereu rezervat: înălțimea panoului nu se schimbă când vin datele (inset_bottom se fixează o dată). */}
        {show && toShow > 0 ? (
          <View style={styles.count} accessible accessibilityLabel={`Următorul concert: ${show.artist}, la ${hhmm(show.starts_at)}`}>
            <Ionicons name="musical-notes" size={17} color={v4.soft} />
            <Text style={styles.countLabel} numberOfLines={1}>
              {show.artist.toUpperCase()} URCĂ ÎN
            </Text>
            <Text style={styles.countNum}>
              {Math.floor(toShow / 60000)}
              <Text style={styles.countUnit}>M </Text>
              {String(Math.floor((toShow % 60000) / 1000)).padStart(2, '0')}
              <Text style={styles.countUnit}>S</Text>
            </Text>
          </View>
        ) : (
          <View style={[styles.count, styles.countEmpty]} accessible accessibilityLabel={acasa ? 'Niciun concert în curând' : 'Se încarcă programul'}>
            <Ionicons name="musical-notes" size={17} color={v4.text3} />
            <Text style={[styles.countLabel, { color: v4.text3 }]} numberOfLines={1}>
              {acasa ? 'NICIUN CONCERT ÎN CURÂND' : 'SE ÎNCARCĂ PROGRAMUL…'}
            </Text>
          </View>
        )}
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 8, right: 8, maxWidth: 560, marginHorizontal: 'auto', zIndex: 5 },
  sheet: { borderRadius: 32, padding: 16 },
  h3: { fontFamily: v4fonts.display, fontSize: 28, lineHeight: 30, letterSpacing: -1.1, color: v4.text, marginBottom: 12 },
  quick: { flexDirection: 'row', gap: 8 },
  qWrap: { flex: 1 },
  q: { minHeight: 104, borderRadius: 22, padding: 12, justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: v4.glassEdge },
  minRow: { flexDirection: 'row', alignItems: 'flex-end' },
  min: { fontFamily: v4fonts.display, fontSize: 38, lineHeight: 38, letterSpacing: -1.9, color: v4.text, paddingRight: 3 },
  unit: { fontFamily: v4fonts.bold, fontSize: 12, color: v4.text2, marginBottom: 4 },
  label: { fontFamily: v4fonts.medium, fontSize: 12, color: v4.text2, marginTop: 4 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 16, borderRadius: 999, marginTop: 10, backgroundColor: v4.softBg, borderWidth: 1, borderColor: v4.softEdge },
  countLabel: { flex: 1, fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.6, color: v4.soft },
  countNum: { fontFamily: v4fonts.display, fontSize: 22, letterSpacing: -0.9, color: v4.soft, fontVariant: ['tabular-nums'] },
  countUnit: { fontFamily: v4fonts.bold, fontSize: 10 },
  countEmpty: { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: v4.glassEdge },
});
