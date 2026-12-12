import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/v4/Backdrop';
import { useTabBarSpace } from '@/lib/layout';
import { fonts, v4 } from '@/theme';

// Erou v4 (INTERFATA.md): titlu pe două rânduri, al doilea lila, peste poza de fundal.
type Props = { title: string; accent?: string; subtitle?: string; photo?: ImageSourcePropType; children?: ReactNode };

export function Screen({ title, accent, subtitle, photo, children }: Props) {
  const tabSpace = useTabBarSpace();
  const { top } = useSafeAreaInsets();
  return (
    <View style={styles.safe}>
      {photo ? <Backdrop source={photo} /> : null}
      <View style={[styles.body, { paddingTop: Math.max(top, 14) + 84, paddingBottom: tabSpace }]}>
        <Text style={styles.title}>
          {title}
          {accent ? <Text style={{ color: v4.accent }}>{'\n' + accent}</Text> : null}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: v4.ink },
  body: { flex: 1, paddingHorizontal: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { fontFamily: fonts.title, fontSize: 50, lineHeight: 50, letterSpacing: -2.25, color: v4.text },
  subtitle: { fontFamily: fonts.body, fontSize: 16, color: v4.text2 },
});
