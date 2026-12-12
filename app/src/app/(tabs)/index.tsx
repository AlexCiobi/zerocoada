import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapNotice } from '@/components/MapNotice';
import { MapView } from '@/components/MapView';
import { RouteBanner } from '@/components/RouteBanner';
import { colors } from '@/theme';

export default function MapTab() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.map}>
        <MapView />
        <RouteBanner />
        <MapNotice />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  map: { flex: 1 },
});
