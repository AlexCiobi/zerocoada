import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import type { ComponentProps } from 'react';
import { usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatTabButton } from '@/components/v4/ChatSheet';
import { Glass } from '@/components/v4/Glass';
import { useDesktop } from '@/lib/desktop';
import { TAB_BAR_BOTTOM, TAB_BAR_HEIGHT } from '@/lib/layout';
import { useMapLayout } from '@/lib/mapLayout';
import { v4 } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
export const TAB_ICONS: Record<string, IconName> = {
  index: 'pulse',
  harta: 'map',
  transport: 'bus',
};

/** INTERFATA.md §4 (v6): sticlă pe toată lățimea, doar iconițe; tabul activ = iconiță verde + punct. */
export function CapsuleTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const { sheetOpen } = useMapLayout();
  const desktop = useDesktop();
  const path = usePathname();
  // pe Hartă fișa locului coboară peste capsulă, ca în Apple Maps
  if (!desktop && path === '/harta' && sheetOpen) return null;
  return (
    <View style={[styles.wrap, { bottom: TAB_BAR_BOTTOM + Math.max(bottom - 8, 0) }]} pointerEvents="box-none">
      <Glass style={styles.capsule}>
        <View style={styles.row} accessibilityRole="tablist">
          {state.routes.map((route, i) => {
            if (!TAB_ICONS[route.name]) return null; // pagini fără tab (Caută)
            if (desktop && route.name === 'harta') return null; // pe desktop harta e mereu în dreapta
            const focused = state.index === i;
            const title = descriptors[route.key].options.title ?? route.name;
            const onPress = () => {
              const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigateToTab(route.key);
            };
            return <Tab key={route.key} title={title} icon={TAB_ICONS[route.name] ?? 'ellipse'} focused={focused} onPress={onPress} />;
          })}
          <ChatTabButton />
        </View>
      </Glass>
    </View>
  );
}

function Tab({ title, icon, focused, onPress }: { title: string; icon: IconName; focused: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={title}
      accessibilityState={{ selected: focused }}
      aria-selected={focused}
      style={({ pressed }) => [styles.tab, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Ionicons name={icon} size={23} color={focused ? v4.accent : v4.text2} />
      <View style={[styles.dot, { opacity: focused ? 1 : 0 }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, maxWidth: 520, marginHorizontal: 'auto' },
  // v6 (INTERFATA.md §4): doar iconițe, butonul de chat e ultimul, în capătul din dreapta
  capsule: { height: TAB_BAR_HEIGHT, borderRadius: 999, paddingLeft: 8, paddingRight: 6, borderColor: 'rgba(255,255,255,0.16)' },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: v4.accent },
});
