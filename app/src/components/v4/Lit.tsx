import { StyleSheet, View } from 'react-native';

/**
 * Verdele „aprins” (INTERFATA v7.2): nu umplem cu verde. Suprafața rămâne închisă, cu o nuanță verde,
 * o margine verde, lumină verde pe dinăuntru și un halou în jur, ca o tastă luminată din spate. Textul și iconița sunt verzi.
 */
export const LIT = {
  backgroundColor: 'rgba(0,224,90,0.12)',
  borderWidth: 1,
  borderColor: 'rgba(0,224,90,0.62)',
  boxShadow: '0 0 26px -6px rgba(0,224,90,0.6), 0 0 2px rgba(0,224,90,0.4)',
} as const;

/** Lumina dinăuntru: primul copil al butonului, sub text și iconiță. */
export function LitFill({ radius = 999 }: { radius?: number }) {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: 'inset 0 0 18px rgba(0,224,90,0.26), inset 0 1px 0 rgba(170,255,205,0.32)' }]} />;
}
