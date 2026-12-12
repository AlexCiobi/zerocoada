import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import type { Optiune } from '../../../shared/types';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Glass } from '@/components/v4/Glass';
import { Mark } from '@/components/v4/Mark';
import { queueLevel, splitMinutes } from '@/lib/minutes';
import { v4, v4fonts, v4queue } from '@/theme';

type Props = {
  option: Optiune;
  first?: boolean;
  index?: number;
  onGo?: (o: Optiune) => void;
  onOrder?: (o: Optiune) => void;
  busy?: boolean;
  disabled?: boolean;
  /** Mai mic: minute 56 în loc de 88 (răspunsul rapid de pe Acum). */
  compact?: boolean;
};

/** Cardul de rezultat v4: minute uriașe, DRUM / COADĂ / PREP, bara de timp, „Du-mă acolo”. */
export function ResultCard({ option: o, first, index = 0, onGo, onOrder, busy, disabled, compact }: Props) {
  const m = splitMinutes(o);
  const qColor = v4queue[queueLevel(o.queue_min)];
  const canOrder = /^(bar|food)-/.test(o.place_id);
  const sum = Math.max(0.001, o.walk_min + o.queue_min + o.prep_min);

  // Cardurile apar unul după altul, la 80 ms (INTERFATA.md, Mișcare).
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(rise, { toValue: 1, delay: index * 80, useNativeDriver: true, speed: 12, bounciness: 4 }).start();
  }, [rise, index]);

  return (
    <Animated.View
      style={{ opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      <Glass style={[styles.card, compact && styles.cardCompact]} edge={first ? 'rgba(201,187,255,0.55)' : undefined}>
        {first ? <View style={styles.firstTint} pointerEvents="none" /> : null}
        <View
          accessible
          accessibilityLabel={`${o.name}, ${o.label}. ${m.total} minute în total: ${m.walk} drum, ${m.queue} coadă, ${m.prep} preparare.${o.price_lei != null ? ` ${o.price_lei} lei.` : ''}${o.camera ? ` Cameră live: ${o.camera.lo}–${o.camera.hi} oameni la coadă.` : ''}`}>
          {first ? (
            <View style={styles.tag}>
              <Mark size={15} color={v4.accent} />
              <Text style={styles.tagText}>CEL MAI RAPID</Text>
            </View>
          ) : null}
          <View style={styles.head}>
            <Text style={styles.name} numberOfLines={2}>{o.name}</Text>
            {o.price_lei != null ? <Text style={styles.price}>{o.price_lei} lei</Text> : null}
          </View>
          <Text style={styles.label} numberOfLines={1}>{o.label}</Text>

          {o.camera ? <CameraBadge lo={o.camera.lo} hi={o.camera.hi} /> : null}

          <View style={styles.tot}>
            <View style={styles.totalBox}>
              <Text style={[styles.total, compact && styles.totalCompact, first && { color: v4.accent }]}>{m.total}</Text>
              <Text style={styles.totalUnit}>MIN</Text>
            </View>
            <View style={styles.parts}>
              <Part label="DRUM" value={m.walk} />
              <Part label="COADĂ" value={m.queue} color={qColor} />
              <Part label="PREP" value={m.prep} />
            </View>
          </View>

          {/* Bara de timp: lățimile = minutele (drum alb, coadă în culoarea cozii, prep gri). */}
          <View style={styles.bar}>
            <View style={[styles.seg, { flex: o.walk_min / sum, backgroundColor: v4.text }]} />
            <View style={[styles.seg, { flex: o.queue_min / sum, backgroundColor: qColor }]} />
            <View style={[styles.seg, { flex: o.prep_min / sum, backgroundColor: v4.text3 }]} />
          </View>
        </View>

        {onGo ? (
          <View style={styles.actions}>
            <PrimaryButton
              label={busy ? 'Pornim…' : 'Du-mă acolo'}
              icon="navigate"
              variant={first ? 'primary' : 'secondary'}
              onPress={() => onGo(o)}
              disabled={busy || disabled}
              accessibilityLabel={`Du-mă la ${o.name}`}
              style={{ flex: 1 }}
            />
            {canOrder && onOrder ? (
              <PrimaryButton icon="bag-add" variant="secondary" onPress={() => onOrder(o)} accessibilityLabel={`Anunță ${o.name} ce ai vrea`} />
            ) : null}
          </View>
        ) : null}
      </Glass>
    </Animated.View>
  );
}

function Part({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <View style={styles.part}>
      <Text style={[styles.partValue, color ? { color } : null]}>{value}</Text>
      <Text style={styles.partLabel}>{label}</Text>
    </View>
  );
}

function CameraBadge({ lo, hi }: { lo: number; hi: number }) {
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0.25, duration: 700, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [blink]);
  return (
    <View style={styles.cam}>
      <Animated.View style={[styles.camDot, { opacity: blink }]} />
      <Text style={styles.camText}>
        CAMERĂ LIVE · {lo}–{hi} OAMENI LA COADĂ
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, padding: 18 },
  cardCompact: { borderRadius: 24, paddingVertical: 14, paddingHorizontal: 16 },
  totalCompact: { fontSize: 56, lineHeight: 56, letterSpacing: -3.4 },
  firstTint: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(201,187,255,0.07)' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  tagText: { fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.6, color: v4.accent },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  name: { flex: 1, fontFamily: v4fonts.display, fontSize: 26, lineHeight: 30, letterSpacing: -0.9, color: v4.text },
  price: { fontFamily: v4fonts.bold, fontSize: 17, color: v4.text, marginTop: 4 },
  label: { fontFamily: v4fonts.body, fontSize: 14, color: v4.text2, marginTop: 4 },
  cam: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 999,
    marginTop: 10,
    backgroundColor: v4.softBg,
    borderWidth: 1,
    borderColor: v4.softEdge,
  },
  camDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: v4.soft },
  camText: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.4, color: v4.soft },
  tot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 12, rowGap: 6, marginTop: 14, marginBottom: 12 },
  totalBox: { flexDirection: 'row', alignItems: 'flex-end' },
  total: { fontFamily: v4fonts.display, fontSize: 88, lineHeight: 84, letterSpacing: -5.3, color: v4.text, paddingRight: 6 },
  totalUnit: { fontFamily: v4fonts.bold, fontSize: 15, letterSpacing: 0.6, color: v4.text2, marginBottom: 10 },
  parts: { flexDirection: 'row', gap: 14, marginLeft: 'auto' },
  part: { alignItems: 'flex-end' },
  partValue: { fontFamily: v4fonts.display, fontSize: 24, lineHeight: 28, color: v4.text },
  partLabel: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.44, color: v4.text2 },
  bar: { flexDirection: 'row', gap: 3, height: 6 },
  seg: { minWidth: 6, borderRadius: 3 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16 },
});
