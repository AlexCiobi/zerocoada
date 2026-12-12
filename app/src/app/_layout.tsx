import { Anton_400Regular } from '@expo-google-fonts/anton';
import { SpaceGrotesk_400Regular, SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { PositionProvider } from '@/lib/position';
import { RouteProvider } from '@/lib/route';
import { UserProvider, useUser } from '@/lib/user';
import { colors } from '@/theme';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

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
  const [loaded, error] = useFonts({ Anton_400Regular, SpaceGrotesk_400Regular, SpaceGrotesk_600SemiBold });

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
          <RootNav />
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
