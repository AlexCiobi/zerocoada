import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { useRoute } from '@/lib/route';
import { colors, fonts, radius, space } from '@/theme';

/** Banda de sus cât timp traseul e activ: „Mergi spre [loc] · [minute]” + X (clearRoute). */
export function RouteBanner() {
  const { active, endRoute } = useRoute();
  const y = useRef(new Animated.Value(-80)).current;

  useEffect(() => {
    if (active) Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 14, bounciness: 6 }).start();
    else y.setValue(-80);
  }, [active, y]);

  if (!active) return null;
  const minutes = Math.max(1, Math.round(active.walk_min));
  return (
    <Animated.View style={[styles.wrap, { transform: [{ translateY: y }] }]} accessibilityLiveRegion="polite">
      <Ionicons name="navigate" size={20} color={colors.accent} />
      <View style={styles.textBox}>
        <Text style={styles.small}>MERGI SPRE</Text>
        <Text style={styles.line} numberOfLines={1}>
          {active.name} <Text style={styles.min}>· {minutes} MIN</Text>
        </Text>
      </View>
      <Pressable onPress={endRoute} accessibilityRole="button" accessibilityLabel="Oprește traseul" hitSlop={10} style={styles.close}>
        <Ionicons name="close" size={22} color={colors.text} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: space.m,
    left: space.m,
    right: space.m,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingLeft: space.l,
    paddingRight: space.s,
    borderRadius: radius.card,
    // sticlă fără blur: fundal semi-transparent + margine (INTERFATA.md acceptă varianta asta)
    backgroundColor: 'rgba(21,21,30,0.88)',
    borderWidth: 1,
    borderColor: colors.line,
  },
  textBox: { flex: 1 },
  small: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.5, color: colors.muted },
  line: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  min: { fontFamily: fonts.title, fontSize: 18, letterSpacing: 0.5, color: colors.accent },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 },
});
