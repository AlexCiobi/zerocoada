import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/v4/Glass';
import { formatTime, useClock } from '@/lib/clock';
import { COLUMN_MAX, HEADER_TOP_GAP } from '@/lib/layout';
import { v4, v4fonts } from '@/theme';

/** Butoanele care plutesc sus (INTERFATA.md §2): simbolul în cerc lila, în dreapta pastila „Comenzi”. */
export function TopBar({ right = 'comenzi' }: { right?: 'comenzi' | 'clock' }) {
  const { top } = useSafeAreaInsets();
  const clock = useClock();
  const barTop = Math.max(top, 14) + HEADER_TOP_GAP;
  return (
    <>
    {/* Când derulezi, titlul trece pe sub butoane și se stinge în fundal (nu se suprapune peste ele). */}
    <LinearGradient pointerEvents="none" colors={[v4.ink, 'rgba(5,6,5,0.82)', 'rgba(5,6,5,0)']} locations={[0, 0.55, 1]} style={[styles.fade, { height: barTop + 48 + 22 }]} />
    <View style={[styles.wrap, { top: barTop }]} pointerEvents="box-none">
      <View style={styles.clockRow} accessible accessibilityLabel={`Ora festivalului ${formatTime(clock.simTime)}`}>
        <View style={[styles.dot, { opacity: clock.live ? 1 : 0.35 }]} />
        <Text style={styles.clock}>{formatTime(clock.simTime)}</Text>
      </View>
      {right === 'comenzi' ? (
        <Pressable onPress={() => router.navigate('/comenzi')} accessibilityRole="button" accessibilityLabel="Comenzi">
          <Glass style={styles.round}>
            <Ionicons name="bag-handle" size={20} color={v4.text} />
          </Glass>
        </Pressable>
      ) : null}
    </View>
    </>
  );
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 6 };

const styles = StyleSheet.create({
  fade: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9 },
  wrap: { position: 'absolute', left: 12, right: 12, maxWidth: COLUMN_MAX, marginHorizontal: 'auto', zIndex: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clockRow: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  clock: { fontFamily: v4fonts.display, fontSize: 30, letterSpacing: -1.2, color: v4.text, fontVariant: ['tabular-nums'], textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: v4.accent },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', ...shadow },
});
