import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Capsula de taburi (INTERFATA.md §4): 66 înălțime, 22 de jos.
export const TAB_BAR_HEIGHT = 66;
export const TAB_BAR_BOTTOM = 22;

/** Cât spațiu lasă ecranele jos ca să nu intre conținutul sub capsula care plutește. */
export function useTabBarSpace(): number {
  const { bottom } = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + TAB_BAR_BOTTOM + Math.max(bottom - 8, 0) + 8;
}
