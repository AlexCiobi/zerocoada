import { Platform, useWindowDimensions } from 'react-native';

/** De la lățimea asta, pe web, aplicația trece pe varianta de desktop: coloana aplicației în stânga, harta mare în dreapta. */
export const DESKTOP_MIN = 1024;
/** Lățimea coloanei aplicației pe desktop. */
export const DESKTOP_COLUMN = 430;

/** true pe web, pe ecran lat (laptop, monitor). Pe telefon și în aplicația nativă e mereu false. */
export function useDesktop(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN;
}
