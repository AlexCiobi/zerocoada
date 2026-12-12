import { useEffect, useReducer, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Modal, Platform, Pressable, StyleSheet, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';

// Arcurile din SwiftUI (response = cât durează, dampingFraction = cât sare), traduse pentru Animated.spring.
const spring = (response: number, dampingFraction: number) => ({
  stiffness: ((2 * Math.PI) / response) ** 2,
  damping: (4 * Math.PI * dampingFraction) / response,
  mass: 1,
});
export const springs = {
  /** foi și fișe care se deschid: un arc mic la capăt */
  open: spring(0.5, 0.8),
  /** închiderile nu sar niciodată */
  close: spring(0.36, 1),
  /** elemente care apar (benzi, carduri): sar vizibil */
  pop: spring(0.45, 0.65),
  /** apăsarea: scurtă, fără arc */
  press: spring(0.16, 1),
  /** eliberarea: revine cu arc */
  release: spring(0.42, 0.55),
  /** pastila taburilor alunecă */
  slide: spring(0.42, 0.82),
} as const;
export type Spring = keyof typeof springs;

// Arc pentru CSS (web): același arc ca release, eșantionat în linear().
export const CSS_SPRING = 'linear(0, 0.0263, 0.0955, 0.1943, 0.3107, 0.4348, 0.5586, 0.676, 0.7824, 0.8751, 0.9525, 1.0144, 1.0612, 1.0941, 1.1146, 1.1246, 1.126, 1.1207, 1.1105, 1.0972, 1.082, 1.0663, 1.0508, 1.0364, 1.0235, 1.0124, 1.0032, 0.996, 0.9907, 0.9871, 0.985, 0.9841, 0.9842, 0.9851, 0.9866, 0.9883, 0.9903, 0.9923, 0.9942, 0.996, 0.9975, 0.9988, 0.9999, 1.0007, 1.0013, 1.0017, 1.0019, 1.002, 1)';
export const CSS_SPRING_MS = 770;

let reduce = false;
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => { reduce = v; }).catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => { reduce = v; });

/** Animated.spring cu arcul ales; cu „Reducere mișcare” devine o trecere scurtă, fără arc. */
export function animate(v: Animated.Value, toValue: number, preset: Spring = 'open', delay = 0) {
  if (reduce) return Animated.timing(v, { toValue, duration: 160, delay, useNativeDriver: true });
  return Animated.spring(v, { toValue, delay, useNativeDriver: true, ...springs[preset] });
}

// Locul ultimei atingeri: foile se deschid din el (ca zoom-ul din iOS).
let last: { x: number; y: number } | null = null;
export const rememberPress = (e: GestureResponderEvent) => { last = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }; };
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => { last = { x: e.clientX, y: e.clientY }; }, true);
}

/**
 * Deschidere din punctul atins: `box` merge pe un View nescalat (îl măsurăm), `zoom` pe copilul lui.
 * kind 'sheet' = foaie lipită de jos: urcă de jos cu arc (ca foile iOS), nu din deget.
 */
export function useZoom(visible: boolean, kind: 'zoom' | 'sheet' = 'zoom') {
  const p = useRef(new Animated.Value(0)).current;
  const box = useRef<ComponentRef<typeof View>>(null);
  const [origin, setOrigin] = useState('50% 100%');
  const [h, setH] = useState(900);
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (!visible) {
      animate(p, 0, 'close').start(({ finished }) => finished && setMounted(false));
      return;
    }
    setMounted(true);
    const o = last;
    last = null;
    const go = () => animate(p, 1, 'open').start();
    // un cadru, ca foaia să fie montată și măsurabilă
    requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return go();
      el.measureInWindow((x, y, w, hh) => {
        if (w && hh) {
          setH(hh);
          if (o) setOrigin(`${Math.round(o.x - x)}px ${Math.round(o.y - y)}px`);
        }
        go();
      });
    });
  }, [visible, p]);

  const fade = p.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const zoom =
    kind === 'sheet'
      ? { transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : h + 40, 0] }) }], opacity: reduce ? fade : 1 }
      : {
          opacity: p.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
          transformOrigin: origin,
          transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0.97 : 0.08, 1] }) }],
        };
  return { p, box, mounted, fade, zoom };
}

/** Modal cu fundal care se întunecă și foaia care se deschide din atingere (sau urcă de jos). Rămâne montat cât se închide. */
export function ZoomModal({ visible, onClose, kind = 'zoom', style, children, closeLabel = 'Închide' }: {
  visible: boolean;
  onClose: () => void;
  kind?: 'zoom' | 'sheet';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  closeLabel?: string;
}) {
  const z = useZoom(visible, kind);
  if (!visible && !z.mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.shade, { opacity: z.fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} />
      </Animated.View>
      <View ref={z.box} style={style} pointerEvents={visible ? 'box-none' : 'none'} accessibilityViewIsModal>
        <Animated.View style={z.zoom}>{children}</Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({ shade: { backgroundColor: 'rgba(2,3,2,0.6)' } });

/**
 * Morph: cutia își schimbă înălțimea cu arc când se schimbă conținutul (pas nou în SOS, rezervare → bilet, se încarcă → răspuns),
 * în loc să sară. Conținutul se măsoară la mărimea lui naturală, cutia îl decupează cât crește sau scade.
 */
export function Morph({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const h = useRef(new Animated.Value(0)).current;
  const known = useRef<number | null>(null);
  const [, force] = useReducer((n: number) => n + 1, 0);
  return (
    <Animated.View style={[style, known.current === null ? null : { height: h, overflow: 'hidden' }]}>
      <View
        onLayout={(e) => {
          const v = e.nativeEvent.layout.height;
          if (known.current === null) { known.current = v; h.setValue(v); force(); return; }
          if (Math.abs(v - known.current) < 1) return;
          known.current = v;
          if (reduce) h.setValue(v);
          else Animated.spring(h, { toValue: v, useNativeDriver: false, ...springs.open }).start();
        }}>
        {children}
      </View>
    </Animated.View>
  );
}

/** Apare: conținut nou se ridică ușor și se aprinde (arcul pop). Pune-i un key ca să se repete la fiecare stare nouă. */
export function Appear({ children, style, delay = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; delay?: number }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => { animate(p, 1, 'pop', delay).start(); }, [p, delay]);
  return (
    <Animated.View
      style={[style, { opacity: p.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }), transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : 10, 0] }) }, { scale: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 1 : 0.98, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Ieșire lină pentru ceva care dispare din stare (banda de traseu, mesajul organizatorului):
 * ține ultima valoare montată cât se joacă ieșirea, apoi o scoate. `p` merge 1 → 0.
 */
export function useExit<T>(value: T | null | undefined) {
  const [shown, setShown] = useState(value ?? null);
  const p = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    if (value) { setShown(value); animate(p, 1, 'pop').start(); }
    else animate(p, 0, 'close').start(({ finished }) => finished && setShown(null));
  }, [value, p]);
  return { shown: value ?? shown, p };
}
