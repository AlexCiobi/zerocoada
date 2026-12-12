import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ChatScreen from '@/chat/ChatScreen';
import { useTabBarSpace } from '@/lib/layout';
import { usePosition } from '@/lib/position';
import { useRoute } from '@/lib/route';
import { useUser } from '@/lib/user';
import { colors, fonts, space } from '@/theme';

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

/** Contract §8: chatul lui Alexandru, cu datele aplicației. onShowOnMap = aceeași pornire ca „Du-mă acolo”. */
export default function ChatTab() {
  const { user } = useUser();
  const position = usePosition();
  const { startRoute } = useRoute();
  const tabSpace = useTabBarSpace();

  return (
    <SafeAreaView style={[styles.safe, { paddingBottom: tabSpace }]} edges={['top']}>
      {user && position ? (
        <ChatScreen userId={user.id} position={position} apiUrl={API_URL} onShowOnMap={startRoute} />
      ) : (
        // ChatScreenProps cere o poziție reală: așteptăm prima `positionChanged` de la hartă.
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.muted}>Se încarcă poziția…</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s },
  muted: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
});
