import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

/**
 * Verdele „aprins” (INTERFATA v7.3): nu umplem cu verde și nu strălucim mult.
 * O tastă de sticlă verde, cu volum: mai luminoasă sus, mai adâncă jos, o muchie de lumină sus,
 * umbră neagră dedesubt (stă deasupra suprafeței) și doar o urmă de halou verde. Textul și iconița sunt verzi.
 */
export const LIT = {
  backgroundColor: 'rgba(0,224,90,0.08)',
  borderWidth: 1,
  borderColor: 'rgba(0,224,90,0.5)',
  boxShadow: '0 1px 0 rgba(0,0,0,0.55), 0 8px 16px -6px rgba(0,0,0,0.7), 0 0 10px -4px rgba(0,224,90,0.3)',
} as const;

/** Volumul: primul copil al butonului, sub text și iconiță. */
export function LitFill({ radius = 999 }: { radius?: number }) {
  return (
    <>
      <LinearGradient pointerEvents="none" colors={['rgba(0,224,90,0.30)', 'rgba(0,224,90,0.10)', 'rgba(0,224,90,0.04)']} locations={[0, 0.55, 1]} style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: 'inset 0 1px 0 rgba(190,255,215,0.45), inset 0 -3px 4px -2px rgba(0,0,0,0.45)' }]} />
    </>
  );
}
