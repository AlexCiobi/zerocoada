import { Tabs } from 'expo-router';

import { CapsuleTabBar } from '@/components/v4/CapsuleTabBar';
import { MessageBanner } from '@/components/v4/MessageBanner';
import { v4 } from '@/theme';

const TABS: { name: string; title: string }[] = [
  { name: 'index', title: 'Hartă' },
  { name: 'cauta', title: 'Caută' },
  { name: 'chat', title: 'Chat' },
  { name: 'comenzi', title: 'Comenzi' },
  { name: 'transport', title: 'Transport' },
];

export default function TabLayout() {
  return (
    <Tabs
      // capsula + banda cu mesajul organizatorului deasupra tuturor taburilor
      tabBar={(props) => (
        <>
          <MessageBanner />
          <CapsuleTabBar {...props} />
        </>
      )}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: v4.ink } }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            // Harta se montează de la pornire, ca poziția să vină și dacă omul deschide direct alt tab.
            lazy: t.name !== 'index',
          }}
        />
      ))}
    </Tabs>
  );
}
