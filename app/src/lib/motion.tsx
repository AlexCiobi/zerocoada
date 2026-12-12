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
export function animate(v: Animated.Value, toValue: number, preset: Spring = 'open', delay = 0, native = true) {
  if (reduce) return Animated.timing(v, { toValue, duration: 160, delay, useNativeDriver: native });
  return Animated.spring(v, { toValue, delay, useNativeDriver: native, ...springs[preset] });
}

// ---------- morph: lucrul apăsat devine foaia (ca zoom-ul / matchedGeometry din iOS) ----------
type Rect = { x: number; y: number; w: number; h: number };
type Source = Rect & { r: number; bg: string | null; el: HTMLElement | null };
let last: { x: number; y: number; t: number; el: HTMLElement | null } | null = null;
export const rememberPress = (e: GestureResponderEvent) => { last = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, t: Date.now(), el: null }; };
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    const el = (e.target as Element | null)?.closest?.('[role="button"],[role="tab"],[role="link"],button,a') as HTMLElement | null;
    last = { x: e.clientX, y: e.clientY, t: Date.now(), el };
  }, true);
}
// Pressable-ul e adesea doar o cutie; forma care se vede (fundal / colțuri) e la unul din primii copii.
function visualOf(el: HTMLElement): HTMLElement {
  let cur: HTMLElement | null = el;
  for (let i = 0; cur && i < 4; i++) {
    const cs = getComputedStyle(cur);
    if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(cs.borderTopLeftRadius) > 0) return cur;
    cur = cur.firstElementChild as HTMLElement | null;
  }
  return el;
}
function sourceOf(el: HTMLElement): Source {
  const v = visualOf(el);
  const r = v.getBoundingClientRect();
  const cs = getComputedStyle(v);
  const bg = cs.backgroundColor;
  return { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(parseFloat(cs.borderTopLeftRadius) || 12, r.height / 2, r.width / 2), bg: bg === 'rgba(0, 0, 0, 0)' ? null : bg, el };
}
function takeSource(): Source | null {
  const l = last;
  last = null;
  if (!l || Date.now() - l.t > 1500) return null; // deschis din cod, nu dintr-o apăsare: fără morph
  if (l.el?.isConnected) return sourceOf(l.el);
  return { x: l.x - 22, y: l.y - 22, w: 44, h: 44, r: 22, bg: null, el: null };
}
// Sursa dispare cât timp ea „este” foaia, și reapare când foaia s-a strâns înapoi în ea.
const hideSource = (s: Source | null) => { if (s?.el) { s.el.style.transition = 'none'; s.el.style.opacity = '0'; } };
const showSource = (s: Source | null) => { if (s?.el) { s.el.style.opacity = ''; const el = s.el; requestAnimationFrame(() => { el.style.transition = ''; }); } };
type Measurable = { current: ComponentRef<typeof View> | null };
const measure = (ref: Measurable, cb: (r: Rect | null) => void) => {
  if (!ref.current) return cb(null);
  ref.current.measureInWindow((x, y, w, h) => cb(w && h ? { x, y, w, h } : null));
};

/**
 * Foaia se naște din lucrul apăsat: o formă (`ghost`) pleacă din dreptunghiul, colțurile și culoarea butonului
 * și se întinde cu arc până la locul și forma foii; foaia apare peste ea când ajunge. La închidere drumul e invers,
 * iar butonul reapare. `box` = cutia nescalată a foii (o măsurăm), `zoom` = stilul copilului ei,
 * `stage` = cutia în care stă `ghost` (de obicei tot ecranul foii).
 * Fără apăsare (deschis din cod) sau cu „Reducere mișcare”: foaia urcă de jos (sheet) sau apare (zoom).
 */
export function useZoom(visible: boolean, opts: { bg: string; radius: number; kind?: 'zoom' | 'sheet' }) {
  const { bg, radius, kind = 'zoom' } = opts;
  const p = useRef(new Animated.Value(0)).current;
  const box = useRef<ComponentRef<typeof View>>(null);
  const stage = useRef<ComponentRef<typeof View>>(null);
  const [geo, setGeo] = useState<{ src: Source; dst: Rect; off: { x: number; y: number } } | null>(null);
  const [h, setH] = useState(900);
  const [mounted, setMounted] = useState(visible);
  const [moving, setMoving] = useState(false);
  const src = useRef<Source | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; if (!visible) return; }
    p.stopAnimation();
    if (visible) {
      setMounted(true);
      const s = takeSource();
      src.current = s;
      // un cadru, ca foaia să fie montată și măsurabilă
      requestAnimationFrame(() =>
        measure(box, (dst) =>
          measure(stage, (off) => {
            if (dst) setH(dst.h);
            if (s && dst && !reduce) { setGeo({ src: s, dst, off: off ?? { x: 0, y: 0 } }); hideSource(s); } else setGeo(null);
            setMoving(true);
            animate(p, 1, 'open', 0, false).start(({ finished }) => finished && setMoving(false));
          }),
        ),
      );
    } else {
      const s = src.current;
      const go = (g: typeof geo) => {
        setGeo(g);
        setMoving(true);
        animate(p, 0, 'close', 0, false).start(({ finished }) => {
          if (!finished) return;
          setMoving(false);
          showSource(s);
          src.current = null;
          setMounted(false);
        });
      };
      // butonul s-ar fi putut muta între timp (scroll): ne întoarcem unde e acum
      if (s?.el?.isConnected && !reduce) { const fresh = { ...sourceOf(s.el), bg: s.bg }; measure(box, (dst) => measure(stage, (off) => go(dst ? { src: fresh, dst, off: off ?? { x: 0, y: 0 } } : null))); }
      else go(s && geo ? geo : null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  useEffect(() => () => showSource(src.current), []);

  const fade = p.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  let zoom: object;
  let ghost: ReactNode = null;
  if (geo) {
    const { src: s, dst, off } = geo;
    // foaia apare abia când forma a ajuns aproape: până atunci „ea” e forma care crește
    zoom = {
      opacity: p.interpolate({ inputRange: [0, 0.5, 0.85], outputRange: [0, 0, 1], extrapolate: 'clamp' }),
      transformOrigin: `${Math.round(s.x + s.w / 2 - dst.x)}px ${Math.round(s.y + s.h / 2 - dst.y)}px`,
      transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
    };
    if (moving) {
      const lerp = (a: number, b: number) => p.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
      ghost = (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: lerp(s.x - off.x, dst.x - off.x),
            top: lerp(s.y - off.y, dst.y - off.y),
            width: lerp(s.w, dst.w),
            height: lerp(s.h, dst.h),
            borderRadius: lerp(s.r, radius),
            backgroundColor: p.interpolate({ inputRange: [0, 0.35], outputRange: [s.bg ?? bg, bg], extrapolate: 'clamp' }),
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.08)',
            opacity: p.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0], extrapolate: 'clamp' }),
          }}
        />
      );
    }
  } else if (kind === 'sheet') {
    zoom = { transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : h + 40, 0] }) }], opacity: reduce ? fade : 1 };
  } else {
    zoom = { opacity: fade, transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 1 : 0.92, 1] }) }] };
  }
  return { p, box, stage, mounted, fade, zoom, ghost };
}

/** Modal cu fundal care se întunecă și foaia care se naște din butonul apăsat (vezi useZoom). Rămâne montat cât se închide. */
export function ZoomModal({ visible, onClose, kind = 'zoom', style, children, closeLabel = 'Închide', bg = '#1A1C1A', radius = 32 }: {
  visible: boolean;
  onClose: () => void;
  kind?: 'zoom' | 'sheet';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  closeLabel?: string;
  /** culoarea și colțurile foii: forma care crește din buton ajunge la ele */
  bg?: string;
  radius?: number;
}) {
  const z = useZoom(visible, { bg, radius, kind });
  if (!visible && !z.mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View ref={z.stage} style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Animated.View style={[StyleSheet.absoluteFill, styles.shade, { opacity: z.fade }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} />
        </Animated.View>
        {z.ghost}
        <View ref={z.box} style={style} pointerEvents={visible ? 'box-none' : 'none'} accessibilityViewIsModal>
          <Animated.View style={z.zoom}>{children}</Animated.View>
        </View>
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
