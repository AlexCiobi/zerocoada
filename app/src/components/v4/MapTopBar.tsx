import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Glass } from '@/components/v4/Glass';
import { Mark } from '@/components/v4/Mark';
import { useChatSheet } from '@/lib/chatSheet';
import { formatTime, useClock } from '@/lib/clock';
import { v4, v4fonts } from '@/theme';

/** Antetul hărții (app.html #mapNav): simbol, butoane rotunde Prieteni și Caută, pastila lila cu ceasul festivalului. */
export function MapTopBar({ onFriends }: { onFriends?: () => void }) {
  const clock = useClock();
  const chat = useChatSheet();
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
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.logo} accessibilityRole="image" accessibilityLabel="ZeroCoadă">
        <Mark size={24} color={v4.onAccent} />
      </View>
      <View style={styles.right}>
        {onFriends ? (
          <Pressable onPress={onFriends} accessibilityRole="button" accessibilityLabel="Prieteni">
            <Glass style={styles.round}>
              <Ionicons name="people" size={20} color={v4.text} />
            </Glass>
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.navigate('/cauta')} accessibilityRole="button" accessibilityLabel="Caută">
          <Glass style={styles.round}>
            <Ionicons name="search" size={20} color={v4.text} />
          </Glass>
        </Pressable>
        <Pressable
          onPress={() => chat.open()}
          accessibilityRole="button"
          accessibilityLabel={`Ora festivalului ${formatTime(clock.simTime)}${clock.live ? '' : ', nu e live'}. Deschide chatul.`}
          style={styles.pill}>
          <Animated.View style={[styles.dot, { opacity: clock.live ? blink : 0.35 }]} />
          <Text style={styles.clock}>{formatTime(clock.simTime)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 6 };

const styles = StyleSheet.create({
  // top 8: harta își coboară zoom-ul la 84px când e în aplicație (map/src/style.css)
  wrap: { position: 'absolute', top: 8, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 48, height: 48, borderRadius: 24, backgroundColor: v4.accent, alignItems: 'center', justifyContent: 'center', ...shadow },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  pill: { height: 48, borderRadius: 999, paddingHorizontal: 18, backgroundColor: v4.accent, flexDirection: 'row', alignItems: 'center', gap: 8, ...shadow },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: v4.onAccent },
  clock: { fontFamily: v4fonts.bold, fontSize: 15, color: v4.onAccent, fontVariant: ['tabular-nums'] },
});
