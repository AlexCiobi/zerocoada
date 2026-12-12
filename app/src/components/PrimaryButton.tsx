import { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** INTERFATA.md: pastilă 54, umbră verde la principal, se micșorează la 0,96 cu un spring. */
export function PrimaryButton({ label, onPress, disabled, variant = 'primary', style, accessibilityLabel }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  const primary = variant === 'primary';
  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => to(0.96)}
        onPressOut={() => to(1)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: !!disabled }}
        style={[styles.base, primary ? styles.primary : styles.secondary, disabled && styles.off]}>
        <Text style={[styles.text, { color: primary ? colors.accentText : colors.text }]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { height: 54, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  primary: {
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  secondary: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line },
  off: { opacity: 0.5 },
  text: { fontFamily: fonts.bodyBold, fontSize: 15, letterSpacing: 0.5 },
});
