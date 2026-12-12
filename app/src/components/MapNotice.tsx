import { StyleSheet, Text, View } from 'react-native';

import { useRoute } from '@/lib/route';
import { colors, fonts, radius, space } from '@/theme';

/** Pastilă scurtă sus pe hartă (jos e fișa locului): „În curând”, „Locul e închis acum”. */
export function MapNotice() {
  const { notice, active } = useRoute();
  if (!notice) return null;
  return (
    <View style={[styles.wrap, { top: active ? 84 : space.m }]} pointerEvents="none" accessibilityLiveRegion="polite">
      <Text style={styles.text}>{notice.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(21,21,30,0.92)',
    borderWidth: 1,
    borderColor: colors.line,
  },
  text: { fontFamily: fonts.bodyBold, fontSize: 13, letterSpacing: 0.5, color: colors.text },
});
