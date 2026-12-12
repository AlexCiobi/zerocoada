import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Category, FastestRequest, Optiune, PlaceType, Product } from '../../../../shared/types';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ResultCard } from '@/components/ResultCard';
import { Backdrop } from '@/components/v4/Backdrop';
import { Glass } from '@/components/v4/Glass';
import { TopBar } from '@/components/v4/TopBar';
import { fastest } from '@/lib/api';
import { useHeaderBottom, useTabBarSpace } from '@/lib/layout';
import { usePosition } from '@/lib/position';
import { useRoute } from '@/lib/route';
import { useUser } from '@/lib/user';
import { v4, v4fonts } from '@/theme';

const PHOTO = require('../../../assets/images/crowd-hands.jpg');

type IconName = ComponentProps<typeof Ionicons>['name'];
type Item = { key: string; name: string; icon: IconName; req: { products: Product[] } | { category: Category } | { place_type: PlaceType } };

// Grupele și iconițele din docs/design/app.html.
const GROUPS: { title: string; cols: number; items: Item[] }[] = [
  {
    title: 'De băut',
    cols: 4,
    items: [
      { key: 'bere', name: 'Bere', icon: 'beer', req: { products: ['bere'] } },
      { key: 'cola', name: 'Cola', icon: 'pint', req: { products: ['cola'] } },
      { key: 'fanta', name: 'Fanta', icon: 'nutrition', req: { products: ['fanta'] } },
      { key: 'apa', name: 'Apă', icon: 'water', req: { products: ['apa'] } },
    ],
  },
  {
    title: 'De mâncare',
    cols: 3,
    items: [
      { key: 'pizza', name: 'Pizza', icon: 'pizza', req: { products: ['pizza'] } },
      { key: 'burger', name: 'Burger', icon: 'fast-food', req: { products: ['burger'] } },
      { key: 'shaorma', name: 'Shaorma', icon: 'restaurant', req: { products: ['shaorma'] } },
      { key: 'hotdog', name: 'Hot dog', icon: 'fast-food-outline', req: { products: ['hotdog'] } },
      { key: 'cartofi', name: 'Cartofi', icon: 'restaurant-outline', req: { products: ['cartofi'] } },
      { key: 'food', name: 'Orice rapid', icon: 'flash', req: { category: 'food' } },
    ],
  },
  {
    title: 'Locuri',
    cols: 3,
    items: [
      { key: 'wc', name: 'Toaletă', icon: 'male-female', req: { place_type: 'wc' } },
      { key: 'water', name: 'Apă gratuită', icon: 'water-outline', req: { place_type: 'water' } },
      { key: 'topup', name: 'Încarcă brățara', icon: 'card', req: { place_type: 'topup' } },
    ],
  },
];

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

type State = { kind: 'position' } | { kind: 'loading' } | { kind: 'done'; options: Optiune[] } | { kind: 'error'; message: string };

export default function SearchTab() {
  const { user } = useUser();
  const position = usePosition();
  const { startRoute, starting } = useRoute();
  const { top } = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const [item, setItem] = useState<Item | null>(null);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [query, setQuery] = useState('');
  const reqId = useRef(0);
  const headerBottom = useHeaderBottom();
  const heroTop = headerBottom + 28; // titlul, sub butoanele care plutesc

  const search = useCallback(
    async (it: Item) => {
      if (!user) return;
      const id = ++reqId.current;
      setItem(it);
      if (!position) {
        setState({ kind: 'position' }); // pleacă singură când vine poziția (efectul de mai jos)
        return;
      }
      setState({ kind: 'loading' });
      const req = { user_id: user.id, position, ...it.req } as FastestRequest;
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
    reqId.current++;
    setItem(null);
  };

  const groups = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return GROUPS;
    return GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => fold(i.name).includes(q)) })).filter((g) => g.items.length);
  }, [query]);

  // Eroul intră o dată, de jos (16 px, 0,7 s).
  const hero = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    hero.setValue(0);
    Animated.timing(hero, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, [hero, item]);
  const heroStyle = { opacity: hero, transform: [{ translateY: hero.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] };

  return (
    <View style={styles.screen}>
      <Backdrop source={PHOTO} />
      <TopBar onBack={item ? back : () => router.navigate('/')} />

      {!item ? (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: heroTop, paddingBottom: tabSpace + 16 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Animated.View style={heroStyle}>
            <Text style={styles.meta}>
              DRUM + COADĂ + PREPARARE <Text style={styles.slash}>/</Text> LIVE
            </Text>
            <Text style={styles.h1} accessibilityRole="header">
              Ce vrei{'\n'}
              <Text style={{ color: v4.accent }}>mai repede?</Text>
            </Text>
            <Glass style={styles.field}>
              <Ionicons name="search" size={19} color={v4.text} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Bere, pizza, toaletă"
                placeholderTextColor={v4.text3}
                style={styles.fieldInput}
                accessibilityLabel="Caută în listă"
                autoCorrect={false}
              />
            </Glass>
          </Animated.View>

          {groups.map((g) => (
            <View key={g.title}>
              <Text style={styles.sect}>{g.title}</Text>
              <View style={styles.grid}>
                {g.items.map((it) => (
                  <Tile key={it.key} item={it} cols={g.cols} onPress={() => search(it)} />
                ))}
              </View>
            </View>
          ))}
          {groups.length === 0 ? <Text style={styles.empty}>Nimic pentru „{query}”.</Text> : null}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: headerBottom + 16, paddingBottom: tabSpace + 16 }]} showsVerticalScrollIndicator={false}>
          <Animated.View style={heroStyle}>
            <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Înapoi, altceva" hitSlop={8} style={styles.backWrap}>
              <Glass style={styles.back}>
                <Ionicons name="chevron-back" size={20} color={v4.text} />
                <Text style={styles.backText}>Altceva</Text>
              </Glass>
            </Pressable>
            <Text style={styles.resTitle} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
              {item.name}
            </Text>
            <Text style={[styles.meta, { color: v4.text2, marginTop: 6, marginBottom: 14 }]}>
              TOP 3 <Text style={styles.slash}>/</Text> DRUM + COADĂ LA SOSIRE + PREP
            </Text>
          </Animated.View>

          {state.kind === 'position' || state.kind === 'loading' ? (
            <View style={styles.center}>
              <ActivityIndicator color={v4.accent} size="large" />
              <Text style={styles.stateText}>{state.kind === 'position' ? 'Se încarcă poziția…' : 'Calculăm cel mai rapid loc…'}</Text>
            </View>
          ) : null}

          {state.kind === 'error' ? (
            <Glass style={styles.stateBox}>
              <Ionicons name="cloud-offline" size={30} color={v4.accent} />
              <Text style={styles.stateTitle}>Fără conexiune</Text>
              <Text style={styles.stateText}>Nu am putut calcula. Verifică internetul.</Text>
              <Text style={styles.errorDetail} numberOfLines={2}>{state.message}</Text>
              <PrimaryButton label="Încearcă din nou" onPress={() => search(item)} />
            </Glass>
          ) : null}

          {state.kind === 'done' && state.options.length === 0 ? (
            <Glass style={styles.stateBox}>
              <Ionicons name="moon" size={30} color={v4.accent} />
              <Text style={styles.stateTitle}>Nimic deschis</Text>
              <Text style={styles.stateText}>Niciun loc nu are {item.name.toLowerCase()} acum.</Text>
              <PrimaryButton label="Alege altceva" variant="secondary" onPress={back} />
            </Glass>
          ) : null}

          {state.kind === 'done' ? (
            <View style={{ gap: 10 }}>
              {state.options.map((o, i) => (
                <ResultCard
                  key={o.place_id}
                  option={o}
                  index={i}
                  first={i === 0}
                  onGo={startRoute}
                  busy={starting === o.place_id}
                  disabled={starting !== null}
                />
              ))}
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function Tile({ item, cols, onPress }: { item: Item; cols: number; onPress: () => void }) {
  const [pressed, setPressed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  const basis = cols === 4 ? '22.5%' : '31%';
  return (
    <Animated.View style={{ width: basis, flexGrow: 1, aspectRatio: 1, transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={() => (setPressed(true), to(0.96))}
        onPressOut={() => (setPressed(false), to(1))}
        accessibilityRole="button"
        accessibilityLabel={`Caută ${item.name}`}
        style={{ flex: 1 }}>
        <Glass style={styles.tile} edge={pressed ? v4.accent : undefined}>
          <Ionicons name={item.icon} size={24} color={v4.accent} />
          <Text style={styles.tileName} numberOfLines={2}>{item.name}</Text>
        </Glass>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v4.ink },
  scroll: { paddingHorizontal: 16, paddingBottom: 32, width: '100%', maxWidth: 560, alignSelf: 'center' },
  meta: { fontFamily: v4fonts.bold, fontSize: 13, letterSpacing: 0.5, color: v4.text, marginBottom: 10 },
  slash: { color: v4.accent },
  h1: { fontFamily: v4fonts.display, fontSize: 50, lineHeight: 55, letterSpacing: -2.25, color: v4.text },
  field: { marginTop: 22, height: 54, borderRadius: 999, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldInput: { flex: 1, height: '100%', fontFamily: v4fonts.body, fontSize: 16, color: v4.text, outlineStyle: 'none' } as never,
  sect: { fontFamily: v4fonts.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.7, color: v4.text, marginTop: 28, marginBottom: 12, marginHorizontal: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { flex: 1, borderRadius: 22, padding: 12, justifyContent: 'space-between' },
  tileName: { fontFamily: v4fonts.bold, fontSize: 14, lineHeight: 17, color: v4.text },
  empty: { fontFamily: v4fonts.body, fontSize: 15, color: v4.text2, marginTop: 24, textAlign: 'center' },
  backWrap: { alignSelf: 'flex-start' },
  back: { height: 40, borderRadius: 999, paddingLeft: 10, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontFamily: v4fonts.medium, fontSize: 15, color: v4.text },
  resTitle: { fontFamily: v4fonts.display, fontSize: 50, lineHeight: 55, letterSpacing: -2.25, color: v4.text, marginTop: 14 },
  center: { alignItems: 'center', gap: 10, paddingVertical: 40 },
  stateBox: { borderRadius: 28, padding: 24, alignItems: 'center', gap: 10 },
  stateTitle: { fontFamily: v4fonts.display, fontSize: 24, color: v4.text },
  stateText: { fontFamily: v4fonts.body, fontSize: 15, color: v4.text2, textAlign: 'center' },
  errorDetail: { fontFamily: v4fonts.body, fontSize: 11, color: v4.text3, textAlign: 'center', marginBottom: 6 },
});
