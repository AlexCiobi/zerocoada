import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import type { LngLat, Optiune } from '../../../../shared/types';
import { ResultCard } from '@/components/ResultCard';
import { Screen } from '@/components/Screen';
import { fastest } from '@/lib/api';
import { formatTime, useClock } from '@/lib/clock';
import { useUser } from '@/lib/user';
import { colors, fonts, radius, space } from '@/theme';

// shortcut: poziție fixă la gate-a (places.geojson) până vine contextul de poziție din hartă (sarcina 6).
const TEST_POSITION: LngLat = { lng: 28.618784, lat: 43.957719 };

// TEMPORAR (sarcina 3): arată că /api/fastest ajunge în aplicație. Grila de căutare vine la sarcina 7.
export default function SearchTab() {
  const { user } = useUser();
  const clock = useClock();
  const [options, setOptions] = useState<Optiune[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      setOptions(await fastest({ user_id: user.id, products: ['cola'], position: TEST_POSITION }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [user]);

  useEffect(() => {
    run();
  }, [run]);

  return (
    <Screen title="Caută" subtitle={`Test Cola · ora festivalului ${formatTime(clock.simTime)}${clock.live ? '' : ' (nu e live)'}`}>
      <ScrollView contentContainerStyle={styles.list}>
        <Pressable onPress={run} disabled={busy} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{busy ? 'CAUT…' : 'CAUTĂ COLA'}</Text>
        </Pressable>
        {busy && !options ? <ActivityIndicator color={colors.accent} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {options?.length === 0 ? <Text style={styles.muted}>Nicio variantă acum.</Text> : null}
        {options?.map((o, i) => <ResultCard key={o.place_id} option={o} first={i === 0} />)}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m, paddingTop: space.s, paddingBottom: space.xxl },
  button: {
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 15, letterSpacing: 0.5, color: colors.accentText },
  error: { fontFamily: fonts.body, fontSize: 15, color: colors.hot },
  muted: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
});
