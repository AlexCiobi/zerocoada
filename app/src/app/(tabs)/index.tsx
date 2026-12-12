import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapNotice } from '@/components/MapNotice';
import { MapView } from '@/components/MapView';
import { RouteBanner } from '@/components/RouteBanner';
import { MapTopBar } from '@/components/v4/MapTopBar';
import { SosButton } from '@/components/v4/Sos';
import { useTabBarSpace } from '@/lib/layout';
import { useRoute } from '@/lib/route';
import { v4 } from '@/theme';

export default function MapTab() {
  const tabSpace = useTabBarSpace();
  const { active } = useRoute();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Harta se oprește deasupra capsulei, ca butoanele din fișa locului să nu fie acoperite. */}
      <View style={[styles.map, { marginBottom: tabSpace }]}>
        <MapView />
        {active ? <RouteBanner /> : <MapTopBar />}
        <SosButton />
        <MapNotice />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: v4.ink },
  map: { flex: 1, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
});
