import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

/**
 * Verdele „aprins” (INTERFATA v7.1): lumină de sus, verde plin la mijloc, mai adânc jos, o linie de lumină pe muchia de sus
 * și un halou verde discret dedesubt, ca un buton fizic luminat din spate. Doar pe acțiunea principală.
 */
export const LIT = {
  boxShadow: '0 0 0 0.5px rgba(150,255,190,0.35), 0 10px 26px -8px rgba(0,224,90,0.6), 0 2px 6px rgba(0,0,0,0.35)',
} as const;

/** Pune-l primul copil în butonul verde (sub text și iconiță); butonul își păstrează forma și raza. */
export function LitFill({ radius = 999 }: { radius?: number }) {
  return (
    <>
      <LinearGradient pointerEvents="none" colors={['#5CFF9E', '#00E05A', '#00B84A']} locations={[0, 0.48, 1]} style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: 'inset 0 1px 0.5px rgba(255,255,255,0.65), inset 0 -2px 4px rgba(0,70,28,0.35)' }]} />
    </>
  );
}
