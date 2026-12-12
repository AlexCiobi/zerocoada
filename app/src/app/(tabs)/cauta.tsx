import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { FastestRequest, Optiune, PlaceType, Product } from '../../../../shared/types';
import { ResultCard } from '@/components/ResultCard';
import { Screen } from '@/components/Screen';
import { fastest } from '@/lib/api';
import { usePosition } from '@/lib/position';
import { useRoute } from '@/lib/route';
import { useUser } from '@/lib/user';
import { colors, fonts, radius, space } from '@/theme';

type Item = { key: string; name: string; emoji: string } & (
  | { products: Product[]; place_type?: never }
  | { place_type: PlaceType; products?: never }
);

const ITEMS: Item[] = [
  { key: 'cola', name: 'Cola', emoji: '🥤', products: ['cola'] },
  { key: 'fanta', name: 'Fanta', emoji: '🍊', products: ['fanta'] },
  { key: 'bere', name: 'Bere', emoji: '🍺', products: ['bere'] },
  { key: 'apa', name: 'Apă', emoji: '💧', products: ['apa'] },
  { key: 'pizza', name: 'Pizza', emoji: '🍕', products: ['pizza'] },
  { key: 'burger', name: 'Burger', emoji: '🍔', products: ['burger'] },
  { key: 'shaorma', name: 'Shaorma', emoji: '🌯', products: ['shaorma'] },
  { key: 'wc', name: 'Toaletă', emoji: '🚻', place_type: 'wc' },
  { key: 'water', name: 'Apă gratuită', emoji: '🚰', place_type: 'water' },
  { key: 'topup', name: 'Încărcare brățară', emoji: '💳', place_type: 'topup' },
];

type State =
  | { kind: 'position' }
  | { kind: 'loading' }
  | { kind: 'done'; options: Optiune[] }
  | { kind: 'error'; message: string };

export default function SearchTab() {
  const { user } = useUser();
  const position = usePosition();
  const { startRoute, starting } = useRoute();
  const [item, setItem] = useState<Item | null>(null);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const reqId = useRef(0);

  const search = useCallback(
    async (it: Item) => {
      if (!user) return;
      const id = ++reqId.current;
      setItem(it);
      if (!position) {
        // Cererea pleacă singură când trimite harta prima poziție (efectul de mai jos).
        setState({ kind: 'position' });
        return;
      }
      setState({ kind: 'loading' });
      const req: FastestRequest = it.products
        ? { user_id: user.id, position, products: it.products }
        : { user_id: user.id, position, place_type: it.place_type };
      try {
        const options = (await fastest(req)).slice(0, 3);
        if (id === reqId.current) setState({ kind: 'done', options });
      } catch (e) {
        if (id === reqId.current) setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
      }
    },
    [user, position],
  );

  useEffect(() => {
    if (position && item && state.kind === 'position') search(item);
  }, [position, item, state.kind, search]);

  const back = () => {
    reqId.current++; // ignoră răspunsul care încă vine
    setItem(null);
  };

  if (!item) {
    return (
      <Screen title="Caută" subtitle="Ce vrei cel mai repede?">
        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {ITEMS.map((it) => (
            <Pressable
              key={it.key}
              onPress={() => search(it)}
              accessibilityRole="button"
              accessibilityLabel={`Caută ${it.name}`}
              style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}>
              <Text style={styles.emoji}>{it.emoji}</Text>
              <Text style={styles.tileName}>{it.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen title={item.name} subtitle="Drum + coadă la sosire + preparare">
      <Pressable onPress={back} accessibilityRole="button" style={styles.back} hitSlop={8}>
        <Ionicons name="arrow-back" size={18} color={colors.text} />
        <Text style={styles.backText}>ALTCEVA</Text>
      </Pressable>
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {state.kind === 'position' ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent} size="large" />
            <Text style={styles.muted}>Se încarcă poziția…</Text>
          </View>
        ) : null}

        {state.kind === 'loading' ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent} size="large" />
            <Text style={styles.muted}>Calculăm cel mai rapid loc…</Text>
          </View>
        ) : null}

        {state.kind === 'error' ? (
          <View style={styles.center}>
            <Ionicons name="cloud-offline" size={32} color={colors.hot} />
            <Text style={styles.stateTitle}>Nu am putut căuta</Text>
            <Text style={styles.muted}>Verifică internetul și încearcă din nou.</Text>
            <Text style={styles.errorDetail} numberOfLines={3}>{state.message}</Text>
            <Pressable onPress={() => search(item)} accessibilityRole="button" style={styles.primary}>
              <Text style={styles.primaryText}>ÎNCEARCĂ DIN NOU</Text>
            </Pressable>
          </View>
        ) : null}

        {state.kind === 'done' && state.options.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="search" size={32} color={colors.muted} />
            <Text style={styles.stateTitle}>Nimic deschis acum</Text>
            <Text style={styles.muted}>Niciun loc nu are {item.name.toLowerCase()} în acest moment.</Text>
            <Pressable onPress={back} accessibilityRole="button" style={styles.secondary}>
              <Text style={styles.secondaryText}>ALEGE ALTCEVA</Text>
            </Pressable>
          </View>
        ) : null}

        {state.kind === 'done'
          ? state.options.map((o, i) => <ResultCard
                key={o.place_id}
                option={o}
                first={i === 0}
                onGo={startRoute}
                busy={starting === o.place_id}
                disabled={starting !== null}
              />)
          : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, paddingTop: space.s, paddingBottom: space.xxl },
  tile: {
    // 2 coloane: puțin sub jumătate, flexGrow umple restul
    width: '47%',
    flexGrow: 1,
    minHeight: 92,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    justifyContent: 'space-between',
    gap: space.s,
  },
  tilePressed: { borderColor: colors.accent },
  emoji: { fontSize: 32, lineHeight: 38 },
  tileName: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text },
  back: { flexDirection: 'row', alignItems: 'center', gap: space.xs, alignSelf: 'flex-start', paddingVertical: space.xs },
  backText: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.5, color: colors.text },
  list: { gap: space.m, paddingTop: space.s, paddingBottom: space.xxl },
  center: { alignItems: 'center', gap: space.s, paddingVertical: space.xxl, paddingHorizontal: space.l },
  stateTitle: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.text, textAlign: 'center' },
  muted: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, textAlign: 'center' },
  errorDetail: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, textAlign: 'center', opacity: 0.7 },
  primary: {
    marginTop: space.m,
    height: 52,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: fonts.bodyBold, fontSize: 15, letterSpacing: 0.5, color: colors.accentText },
  secondary: {
    marginTop: space.m,
    height: 52,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontFamily: fonts.bodyBold, fontSize: 15, letterSpacing: 0.5, color: colors.text },
});
