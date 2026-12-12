import { StyleSheet, Text, View } from 'react-native';

import type { Optiune } from '../../../shared/types';
import { colors, fonts, radius, space } from '@/theme';

const min = (n: number) => Math.round(n);

export function ResultCard({ option, first }: { option: Optiune; first?: boolean }) {
  const o = option;
  return (
    <View style={[styles.card, first && styles.first]}>
      {first ? <Text style={styles.badge}>CEL MAI RAPID</Text> : null}
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{o.name}</Text>
          <Text style={styles.label}>{o.label}</Text>
        </View>
        {o.price_lei != null ? <Text style={styles.price}>{o.price_lei} lei</Text> : null}
      </View>
      <View style={styles.bottom}>
        <Text style={styles.total}>{min(o.total_min)} MIN</Text>
        <View style={styles.cols}>
          <Col title="DRUM" value={o.walk_min} />
          <Col title="COADĂ" value={o.queue_min} />
          <Col title="PREPARARE" value={o.prep_min} />
        </View>
      </View>
      <Text style={styles.sum}>
        {min(o.walk_min)} min drum + {min(o.queue_min)} min coadă + {min(o.prep_min)} min preparare = {min(o.total_min)} min
      </Text>
    </View>
  );
}

function Col({ title, value }: { title: string; value: number }) {
  return (
    <View style={styles.col}>
      <Text style={styles.colTitle}>{title}</Text>
      <Text style={styles.colValue}>{min(value)} min</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.l,
    gap: space.m,
  },
  first: { borderColor: colors.accent, borderWidth: 2 },
  badge: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.5, color: colors.accent },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m },
  name: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.text },
  label: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  price: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.text },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.m },
  total: { fontFamily: fonts.title, fontSize: 44, letterSpacing: 0.5, color: colors.accent, lineHeight: 50 },
  cols: { flexDirection: 'row', gap: space.m },
  col: { alignItems: 'flex-end' },
  colTitle: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.5, color: colors.muted },
  colValue: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  sum: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
});
