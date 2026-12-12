import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname } from 'expo-router';
import { useEffect, useRef, type ComponentType } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ChatScreenProps, Optiune } from '../../../../shared/types';
import ChatScreen from '@/chat/ChatScreen';
import { useChatSheet, type ChatSeedMessage } from '@/lib/chatSheet';
import { COLUMN_MAX, useTabBarSpace } from '@/lib/layout';
import { useMapLayout } from '@/lib/mapLayout';
import { usePosition } from '@/lib/position';
import { useRoute } from '@/lib/route';
import { useUser } from '@/lib/user';
import { v4, v4fonts } from '@/theme';

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

// Preluarea conversației cere ca ChatScreen să accepte `initialMessages` (adaptare la Alexandru,
// vezi raportul). Până atunci prop-ul e ignorat de componentă, iar chatul pornește gol.
type ChatScreenWithSeed = ComponentType<ChatScreenProps & { initialMessages?: ChatSeedMessage[] }>;
const Chat = ChatScreen as unknown as ChatScreenWithSeed;

/** Butonul rotund de chat (62 px), dreapta jos. Pe Hartă stă deasupra panoului „Cel mai rapid”; când panoul e ascuns
 * (fișa locului deschisă sau traseu), coboară în locul lui, sub fișă, deasupra capsulei. */
const PHONE_MAX = 430;
export function ChatFab() {
  const { visible, open } = useChatSheet();
  const tabSpace = useTabBarSpace();
  const onMap = usePathname() === '/harta';
  const map = useMapLayout();
  const { width } = useWindowDimensions();
  if (visible) return null;
  const right = Math.max(16, (Math.min(width, PHONE_MAX) - COLUMN_MAX) / 2); // în cadrul de telefon de pe desktop
  const pos = onMap && map.panelVisible && map.panelBottomSpace > 0 ? { bottom: map.panelBottomSpace + 8, right } : { bottom: tabSpace - 8 - 64 + 2 + (onMap ? 0 : map.screenBarSpace), right: right + 2 };
  return (
    <Pressable onPress={() => open()} accessibilityRole="button" accessibilityLabel="Întreabă asistentul" style={({ pressed }) => [styles.fab, pos, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Ionicons name="chatbubble-ellipses" size={27} color={v4.onAccent} />
    </Pressable>
  );
}

/** Foaia de jos cu chatul (sus la 58 px, colțuri 34). ChatScreen rămâne montat, ca să-și păstreze conversația. */
export function ChatSheet() {
  const { visible, close, seed, seedKey } = useChatSheet();
  const { user } = useUser();
  const position = usePosition();
  const { startRoute } = useRoute();
  const { top } = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current; // 0 = închis, 1 = deschis

  useEffect(() => {
    Animated.spring(y, { toValue: visible ? 1 : 0, useNativeDriver: true, speed: 14, bounciness: 2 }).start();
  }, [visible, y]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, close]);

  // Din fișa chatului: aceeași pornire ca în Caută, apoi închidem foaia ca omul să vadă traseul.
  const showOnMap = (o: Optiune) => {
    close();
    startRoute(o);
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'} accessibilityElementsHidden={!visible} importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'} aria-hidden={!visible}>
      <Animated.View style={[styles.shade, { opacity: y }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Închide chatul" />
      </Animated.View>
      <Animated.View
        style={[styles.sheet, { top: top + 58, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [1200, 0] }) }] }]}
        accessibilityViewIsModal={visible}>
        <View style={styles.head}>
          <View style={styles.grab} />
          <Text style={styles.title} accessibilityRole="header">
            Întreabă
          </Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Închide chatul" hitSlop={8} style={styles.round}>
            <Ionicons name="chevron-down" size={20} color={v4.text} />
          </Pressable>
        </View>
        <View style={{ flex: 1 }}>
          {user && position ? (
            <Chat key={seedKey} userId={user.id} position={position} apiUrl={API_URL} onShowOnMap={showOnMap} initialMessages={seed ?? undefined} />
          ) : (
            <View style={styles.center}>
              <ActivityIndicator color={v4.accent} />
              <Text style={styles.muted}>Se încarcă poziția…</Text>
            </View>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    zIndex: 25,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: v4.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, backgroundColor: 'rgba(2,3,2,0.55)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    maxWidth: 640,
    marginHorizontal: 'auto',
    bottom: 0,
    zIndex: 41,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    overflow: 'hidden',
    backgroundColor: '#0B0D0B',
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: v4.glassEdge,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 18, paddingBottom: 8, paddingLeft: 20, paddingRight: 14 },
  grab: { position: 'absolute', top: 7, left: '50%', width: 40, height: 5, marginLeft: -20, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)' },
  title: { flex: 1, fontFamily: v4fonts.display, fontSize: 22, letterSpacing: -0.7, color: v4.text },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: v4.glass, borderWidth: 1, borderColor: v4.glassEdge },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { fontFamily: v4fonts.body, fontSize: 15, color: v4.text2 },
});
