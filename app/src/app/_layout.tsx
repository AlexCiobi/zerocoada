import { Platform, StyleSheet, View } from 'react-native';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { startClock } from '@/lib/clock';
import { ChatSheetProvider } from '@/lib/chatSheet';
import { FriendsProvider } from '@/lib/friends';
import { MessagesProvider } from '@/lib/messages';
import { PositionProvider } from '@/lib/position';
import { RouteProvider } from '@/lib/route';
import { UserProvider, useUser } from '@/lib/user';
import { colors } from '@/theme';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();
// Ora festivalului pornește o dată pentru toată sesiunea, indiferent de tabul deschis.
startClock();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.surface,
    border: colors.line,
    text: colors.text,
    primary: colors.accent,
  },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    BricolageGrotesque_800ExtraBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    // Pe web, pe ecran lat, aplicația stă într-o coloană de telefon (430 px) centrată pe negru.
    <View style={frame.outer}>
    <View style={frame.phone}>
    <UserProvider>
      <PositionProvider>
        <RouteProvider>
          <FriendsProvider>
          <MessagesProvider>
            <ChatSheetProvider>
              <RootNav />
            </ChatSheetProvider>
          </MessagesProvider>
          </FriendsProvider>
        </RouteProvider>
      </PositionProvider>
    </UserProvider>
    </View>
    </View>
  );
}

const frame = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#000', alignItems: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: 430, overflow: 'hidden', backgroundColor: colors.bg, ...(Platform.OS === 'web' ? { borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(255,255,255,0.08)' } : null) },
});

function RootNav() {
  const { user, ready } = useUser();
  if (!ready) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="intrare" />
        </Stack.Protected>
        {/* Ecranul barmanilor (laptop): nu cere intrare în aplicație. */}
        <Stack.Screen name="bar/[id]" />
      </Stack>
    </ThemeProvider>
  );
}
