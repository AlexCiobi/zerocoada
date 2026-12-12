import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Hartă', icon: 'map' },
  { name: 'cauta', title: 'Caută', icon: 'search' },
  { name: 'chat', title: 'Chat', icon: 'chatbubbles' },
  { name: 'comenzi', title: 'Comenzi', icon: 'receipt' },
  { name: 'transport', title: 'Transport', icon: 'bus' },
];

export default function TabLayout() {
  // DESIGN.md: fără etichete sub 360px lățime
  const { width } = useWindowDimensions();
  const showLabels = width >= 360;
  const { bottom } = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarShowLabel: showLabels,
        // Pe web eticheta se micșora sub iconiță și i se tăiau literele: înălțime fixă + flexShrink 0.
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: (showLabels ? 64 : 52) + bottom,
          paddingTop: 4,
          paddingBottom: 4 + bottom,
        },
        tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 11, lineHeight: 14, flexShrink: 0 },
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            // Harta se montează de la pornire, ca poziția să vină și dacă omul deschide direct alt tab.
            lazy: t.name !== 'index',
            tabBarAccessibilityLabel: t.title, // rămâne și sub 360px, când eticheta e ascunsă
            tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} color={String(color)} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
