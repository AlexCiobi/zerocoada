import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname } from 'expo-router';
import type { ComponentProps } from 'react';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/v4/Glass';
import { useTabBarSpace } from '@/lib/layout';
import { useMessages } from '@/lib/messages';
import { useRoute } from '@/lib/route';
import { v4, v4fonts } from '@/theme';

const ICON: Record<string, ComponentProps<typeof Ionicons>['name']> = { info: 'megaphone', offer: 'pricetag', warning: 'warning' };
const LABEL: Record<string, string> = { info: 'DE LA ORGANIZATORI', offer: 'OFERTĂ', warning: 'ATENȚIE' };

/** Banda cu mesajul organizatorului (contract: messages). Intră de sus, se închide cu X. */
export function MessageBanner() {
  const { current, dismiss } = useMessages();
  const { active } = useRoute();
  const { top } = useSafeAreaInsets();
  const path = usePathname();
  const onMap = path === '/';
  const tabSpace = useTabBarSpace();
  const y = useRef(new Animated.Value(-40)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!current) return;
    y.setValue(-40);
    fade.setValue(0);
    Animated.parallel([
      Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 14, bounciness: 6 }),
      Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [current?.id, y, fade]);

  if (!current) return null;

  // Pe Hartă: sub antet (56) sau sub banda de traseu (80); în stânga stă butonul SOS, în dreapta zoom-ul hărții.
  // În Chat: sus, sub butoane (jos e câmpul de scris).
  // În rest (Caută, Comenzi, Transport): jos, deasupra capsulei, ca titlul ecranului să rămână vizibil.
  const pos = onMap
    ? { top: top + (active ? 88 : 64), left: 68, right: 60 }
    : path === '/chat'
      ? { top: Math.max(top, 14) + 8 + 48 + 8, left: 12, right: 12 }
      : { bottom: tabSpace + 4, left: 12, right: 12 };
  const warning = current.kind === 'warning';

  return (
    <Animated.View style={[styles.wrap, pos, { opacity: fade, transform: [{ translateY: y }] }]} accessibilityLiveRegion="polite">
      <Glass style={styles.band} edge={warning ? 'rgba(245,154,176,0.55)' : v4.softEdge}>
        <View style={[styles.tint, warning && { backgroundColor: 'rgba(245,154,176,0.10)' }]} pointerEvents="none" />
        <Ionicons name={ICON[current.kind] ?? 'megaphone'} size={20} color={warning ? v4.bad : v4.accent} style={{ marginTop: 2 }} />
        <View style={styles.textBox} accessible accessibilityLabel={`${LABEL[current.kind] ?? 'Mesaj'}: ${current.title}. ${current.body ?? ''}`}>
          <Text style={[styles.label, warning && { color: v4.bad }]}>{LABEL[current.kind] ?? 'MESAJ'}</Text>
          <Text style={styles.title}>{current.title}</Text>
          {current.body ? (
            <Text style={styles.body} numberOfLines={3}>
              {current.body}
            </Text>
          ) : null}
        </View>
        <Pressable onPress={() => dismiss(current.id)} accessibilityRole="button" accessibilityLabel="Închide mesajul" hitSlop={10} style={styles.close}>
          <Ionicons name="close" size={18} color={v4.text} />
        </Pressable>
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', zIndex: 30 },
  band: { borderRadius: 24, padding: 14, paddingRight: 8, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tint: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: v4.softBg },
  textBox: { flex: 1, minWidth: 0 },
  label: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.5, color: v4.accent },
  title: { fontFamily: v4fonts.bold, fontSize: 16, lineHeight: 21, color: v4.text, marginTop: 2 },
  body: { fontFamily: v4fonts.body, fontSize: 14, lineHeight: 19, color: v4.text2, marginTop: 2 },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)' },
});
