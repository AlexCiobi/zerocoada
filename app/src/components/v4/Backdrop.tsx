import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { v4 } from '@/theme';

/** Poza de festival (deja virată în indigo, cu granulație) + gradientul spre ink, ca textul să se citească. */
export function Backdrop({ source }: { source: ImageSourcePropType }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={source} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(8,7,26,0.15)', 'rgba(8,7,26,0.35)', 'rgba(8,7,26,0.92)', v4.ink]}
        locations={[0, 0.3, 0.58, 0.75]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
