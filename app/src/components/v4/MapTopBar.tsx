import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Glass } from '@/components/v4/Glass';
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
      <Pressable
        onPress={() => chat.open()}
        accessibilityRole="button"
        accessibilityLabel={`Ora festivalului ${formatTime(clock.simTime)}${clock.live ? '' : ', nu e live'}. Deschide chatul.`}
        style={styles.clockRow}>
        <Animated.View style={[styles.dot, { opacity: clock.live ? blink : 0.35 }]} />
        <Text style={styles.clock}>{formatTime(clock.simTime)}</Text>
      </Pressable>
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
      </View>
    </View>
  );
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 6 };

const styles = StyleSheet.create({
  // top 8: harta își coboară zoom-ul la 84px când e în aplicație (map/src/style.css)
  wrap: { position: 'absolute', top: 8, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  clockRow: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: v4.accent },
  clock: { fontFamily: v4fonts.display, fontSize: 30, letterSpacing: -1.2, color: v4.text, fontVariant: ['tabular-nums'], textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 12 },
  round2: { ...shadow },
});
