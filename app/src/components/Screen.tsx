import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTabBarSpace } from '@/lib/layout';
import { colors, fonts, space } from '@/theme';

type Props = { title: string; subtitle?: string; children?: ReactNode };

export function Screen({ title, subtitle, children }: Props) {
  const tabSpace = useTabBarSpace();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={[styles.body, { paddingBottom: tabSpace }]}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: space.l, gap: space.s },
  title: {
    fontFamily: fonts.title,
    fontSize: 32,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.text,
  },
  subtitle: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
});
