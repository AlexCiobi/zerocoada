import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mark } from '@/components/v4/Mark';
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
    <LinearGradient pointerEvents="none" colors={[v4.ink, 'rgba(8,7,26,0.82)', 'rgba(8,7,26,0)']} locations={[0, 0.55, 1]} style={[styles.fade, { height: barTop + 48 + 22 }]} />
    <View style={[styles.wrap, { top: barTop }]} pointerEvents="box-none">
      <View style={styles.logo} accessibilityRole="image" accessibilityLabel="ZeroCoadă">
        <Mark size={24} color={v4.onAccent} />
      </View>
      {right === 'clock' ? (
        <View style={styles.pill} accessible accessibilityLabel={`Ora festivalului ${formatTime(clock.simTime)}`}>
          <View style={[styles.dot, { opacity: clock.live ? 1 : 0.35 }]} />
          <Text style={styles.pillText}>{formatTime(clock.simTime)}</Text>
        </View>
      ) : (
        <Pressable onPress={() => router.navigate('/comenzi')} accessibilityRole="button" style={styles.pill}>
          <Ionicons name="bag-handle" size={18} color={v4.onAccent} />
          <Text style={styles.pillText}>Comenzi</Text>
        </Pressable>
      )}
    </View>
    </>
  );
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 6 };

const styles = StyleSheet.create({
  fade: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9 },
  wrap: { position: 'absolute', left: 12, right: 12, maxWidth: COLUMN_MAX, marginHorizontal: 'auto', zIndex: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 48, height: 48, borderRadius: 24, backgroundColor: v4.accent, alignItems: 'center', justifyContent: 'center', ...shadow },
  pill: { height: 48, borderRadius: 999, paddingHorizontal: 18, backgroundColor: v4.accent, flexDirection: 'row', alignItems: 'center', gap: 8, ...shadow },
  pillText: { fontFamily: v4fonts.bold, fontSize: 15, color: v4.onAccent },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: v4.onAccent },
});
