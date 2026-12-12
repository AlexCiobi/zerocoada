import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

/**
 * Verdele „aprins” (INTERFATA v7.4): nu umplem cu verde și nu strălucim mult.
 * O tastă de sticlă verde, cu volum: mai luminoasă sus, mai adâncă jos, o muchie de lumină sus,
 * umbră neagră dedesubt (stă deasupra suprafeței) și doar o urmă de halou verde. Textul și iconița sunt verzi.
 */
export const LIT = {
  backgroundColor: 'rgba(0,224,90,0.08)',
  borderWidth: 1,
  borderColor: 'rgba(0,224,90,0.42)',
  boxShadow: '0 1px 0 rgba(0,0,0,0.35), 0 4px 10px -4px rgba(0,0,0,0.5), 0 0 8px -4px rgba(0,224,90,0.18)',
} as const;

/** Volumul: primul copil al butonului, sub text și iconiță. */
export function LitFill({ radius = 999 }: { radius?: number }) {
  return (
    <>
      <LinearGradient pointerEvents="none" colors={['rgba(0,224,90,0.17)', 'rgba(0,224,90,0.08)', 'rgba(0,224,90,0.05)']} locations={[0, 0.55, 1]} style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: 'inset 0 1px 0 rgba(190,255,215,0.22), inset 0 -2px 3px -2px rgba(0,0,0,0.3)' }]} />
    </>
  );
}
