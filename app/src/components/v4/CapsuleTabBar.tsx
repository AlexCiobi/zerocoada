import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import type { ComponentProps } from 'react';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/v4/Glass';
import { TAB_BAR_BOTTOM, TAB_BAR_HEIGHT } from '@/lib/layout';
import { v4, v4fonts } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
export const TAB_ICONS: Record<string, IconName> = {
  index: 'pulse',
  harta: 'map',
  comenzi: 'bag-handle',
  transport: 'bus',
};

/** INTERFATA.md §4: capsulă de sticlă jos; tabul activ e o pastilă lila mai lată, cu iconiță și etichetă. */
export function CapsuleTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { bottom: TAB_BAR_BOTTOM + Math.max(bottom - 8, 0) }]} pointerEvents="box-none">
      <Glass style={styles.capsule}>
        <View style={styles.row} accessibilityRole="tablist">
          {state.routes.map((route, i) => {
            if (!TAB_ICONS[route.name]) return null; // pagini fără tab (Caută)
            const focused = state.index === i;
            const title = descriptors[route.key].options.title ?? route.name;
            const onPress = () => {
              const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigateToTab(route.key);
            };
            return <Tab key={route.key} title={title} icon={TAB_ICONS[route.name] ?? 'ellipse'} focused={focused} onPress={onPress} />;
          })}
        </View>
      </Glass>
    </View>
  );
}

function Tab({ title, icon, focused, onPress }: { title: string; icon: IconName; focused: boolean; onPress: () => void }) {
  // Tabul activ se lățește cu spring (flex 1 → 2,3).
  const grow = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(grow, { toValue: focused ? 1 : 0, useNativeDriver: false, speed: 14, bounciness: 5 }).start();
  }, [focused, grow]);
  const flex = grow.interpolate({ inputRange: [0, 1], outputRange: [1, 2.3] });
  return (
    <Animated.View style={{ flex }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityLabel={title}
        accessibilityState={{ selected: focused }}
        aria-selected={focused}
        style={[styles.tab, focused && styles.active]}>
        <Ionicons name={icon} size={22} color={focused ? v4.onAccent : v4.text2} />
        {focused ? (
          <Text style={styles.label} numberOfLines={1}>
            {title}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, maxWidth: 520, marginHorizontal: 'auto' },
  capsule: { height: TAB_BAR_HEIGHT, borderRadius: 999, padding: 6 },
  row: { flex: 1, flexDirection: 'row', gap: 2 },
  tab: { height: 54, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, overflow: 'hidden' },
  active: {
    backgroundColor: v4.accent,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  label: { fontFamily: v4fonts.bold, fontSize: 14, color: v4.onAccent, flexShrink: 1 },
});
