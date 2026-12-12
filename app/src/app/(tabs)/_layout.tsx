import { Tabs } from 'expo-router';

import { CapsuleTabBar } from '@/components/v4/CapsuleTabBar';
import { ChatSheet } from '@/components/v4/ChatSheet';
import { MessageBanner } from '@/components/v4/MessageBanner';
import { v4 } from '@/theme';

// Taburi vizibile: Acum · Hartă · Comenzi · Plecare. Caută e o pagină deschisă de pe Acum (fără tab).
const TABS: { name: string; title: string; hidden?: boolean }[] = [
  { name: 'index', title: 'Acum' },
  { name: 'harta', title: 'Hartă' },
  { name: 'comenzi', title: 'Comenzi' },
  { name: 'transport', title: 'Plecare' },
  { name: 'cauta', title: 'Caută', hidden: true },
];

export default function TabLayout() {
  return (
    <Tabs
      // capsula (cu butonul de chat în capătul din dreapta), banda cu mesajul organizatorului și foaia chatului, deasupra tuturor ecranelor
      tabBar={(props) => (
        <>
          <MessageBanner />
          <CapsuleTabBar {...props} />
          <ChatSheet />
        </>
      )}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: v4.ink } }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            href: t.hidden ? null : undefined,
            // Harta se montează de la pornire: de la ea vine poziția, chiar dacă omul stă pe Acum.
            lazy: t.name !== 'harta',
          }}
        />
      ))}
    </Tabs>
  );
}
