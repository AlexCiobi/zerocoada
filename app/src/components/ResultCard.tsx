import { StyleSheet, Text, View } from 'react-native';

import type { Optiune } from '../../../shared/types';
import { PrimaryButton } from '@/components/PrimaryButton';
import { queueLevel, splitMinutes } from '@/lib/minutes';
import { colors, fonts, radius, space } from '@/theme';

type Props = { option: Optiune; first?: boolean; onGo?: (o: Optiune) => void; busy?: boolean; disabled?: boolean };

export function ResultCard({ option, first, onGo, busy, disabled }: Props) {
  const m = splitMinutes(option);
  const level = queueLevel(option.queue_min);
  return (
    <View
      style={[styles.card, first && styles.first]}
      accessible
      accessibilityLabel={`${option.name}, ${option.label}. ${m.total} minute în total: ${m.walk} drum, ${m.queue} coadă, ${m.prep} preparare.${option.price_lei != null ? ` ${option.price_lei} lei.` : ''}`}>
      {first ? <Text style={styles.badge}>CEL MAI RAPID</Text> : null}
      <View style={styles.top}>
        <View style={styles.titleBox}>
          <Text style={styles.name} numberOfLines={1}>{option.name}</Text>
          <Text style={styles.label} numberOfLines={1}>{option.label}</Text>
        </View>
        {/* Fără preț de la API nu înseamnă gratuit: nu afișăm nimic. */}
        {option.price_lei != null ? <Text style={styles.price}>{option.price_lei} lei</Text> : null}
      </View>
      <View style={styles.bottom}>
        <View style={styles.totalBox}>
          <Text style={styles.total}>{m.total}</Text>
          <Text style={styles.totalUnit}>MIN</Text>
        </View>
        <View style={styles.cols}>
          <Col title="DRUM" value={m.walk} />
          <Col title="COADĂ" value={m.queue} dot={colors[level]} />
          <Col title="PREPARARE" value={m.prep} />
        </View>
      </View>
      {onGo ? (
        <PrimaryButton
          label={busy ? 'PORNIM…' : 'DU-MĂ ACOLO'}
          variant={first ? 'primary' : 'secondary'}
          onPress={() => onGo(option)}
          disabled={busy || disabled}
          accessibilityLabel={`Du-mă la ${option.name}`}
        />
      ) : null}
    </View>
  );
}

function Col({ title, value, dot }: { title: string; value: number; dot?: string }) {
  return (
    <View style={styles.col}>
      <Text style={styles.colTitle}>{title}</Text>
      <View style={styles.colRow}>
        {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
        <Text style={styles.colValue}>{value} min</Text>
      </View>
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
  titleBox: { flex: 1 },
  name: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.text },
  label: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  price: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.text },
  bottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', columnGap: space.m, rowGap: space.s },
  totalBox: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  total: { fontFamily: fonts.title, fontSize: 44, letterSpacing: 0.5, color: colors.accent, lineHeight: 50 },
  totalUnit: { fontFamily: fonts.title, fontSize: 20, letterSpacing: 0.5, color: colors.accent },
  cols: { flexDirection: 'row', gap: space.l, marginLeft: 'auto' },
  col: { alignItems: 'flex-end', gap: 2 },
  colTitle: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.5, color: colors.muted },
  colRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  colValue: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
});
