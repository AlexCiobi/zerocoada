import { Anton_400Regular } from '@expo-google-fonts/anton';
import { SpaceGrotesk_400Regular, SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { startClock } from '@/lib/clock';
import { ChatSheetProvider } from '@/lib/chatSheet';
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
    Anton_400Regular,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_600SemiBold,
    // v4 (INTERFATA.md)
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
    <UserProvider>
      <PositionProvider>
        <RouteProvider>
          <MessagesProvider>
            <ChatSheetProvider>
              <RootNav />
            </ChatSheetProvider>
          </MessagesProvider>
        </RouteProvider>
      </PositionProvider>
    </UserProvider>
  );
}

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
      </Stack>
    </ThemeProvider>
  );
}
