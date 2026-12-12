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

// ---------- morph: lucrul apăsat devine foaia (ca tranziția zoom din iOS) ----------
type Rect = { x: number; y: number; w: number; h: number };
type Source = Rect & { r: number; el: HTMLElement };
let last: { t: number; el: HTMLElement | null } | null = null;
/** Pe telefon (nativ) nu avem forma butonului: foaia doar apare. Păstrat ca API pentru apelanți. */
export const rememberPress = (_e: GestureResponderEvent) => {};
const WEB = Platform.OS === 'web' && typeof document !== 'undefined';
if (WEB) {
  document.addEventListener('pointerdown', (e) => {
    last = { t: Date.now(), el: (e.target as Element | null)?.closest?.('[role="button"],[role="tab"],[role="link"],button,a') as HTMLElement | null };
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
function sourceOf(el: HTMLElement): Source | null {
  const v = visualOf(el);
  const r = v.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  return { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(parseFloat(getComputedStyle(v).borderTopLeftRadius) || 12, r.height / 2, r.width / 2), el: v };
}
function takeSource(): Source | null {
  const l = last;
  last = null;
  // deschis din cod (nu dintr-o apăsare de acum): fără morph
  return l?.el?.isConnected && Date.now() - l.t < 1500 ? sourceOf(l.el) : null;
}

/** Arc pentru Web Animations: același arc ca în SwiftUI, eșantionat în linear(). */
function springEasing(response: number, dampingFraction: number) {
  const w = (2 * Math.PI) / response;
  const f = (t: number) => {
    if (dampingFraction >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
    const wd = w * Math.sqrt(1 - dampingFraction ** 2);
    return 1 - Math.exp(-dampingFraction * w * t) * (Math.cos(wd * t) + ((dampingFraction * w) / wd) * Math.sin(wd * t));
  };
  let T = 0.1;
  while (T < 3 && [0, 0.1, 0.2, 0.3].some((d) => Math.abs(1 - f(T + d)) > 0.002)) T += 0.01;
  const pts = Array.from({ length: 61 }, (_, i) => +f((T * i) / 60).toFixed(4));
  pts[60] = 1;
  return { easing: `linear(${pts.join(', ')})`, ms: Math.round(T * 1000) };
}
// deschidere: arc cu o urmă de sărire (ca .snappy din iOS); închidere: fără sărire, mai scurtă
const OPEN = springEasing(0.5, 0.86);
const CLOSE = springEasing(0.38, 1);

/**
 * Cadrele morph-ului: foaia reală (cu tot conținutul) e scalată uniform ca să acopere butonul și e decupată
 * (clip-path) la exact forma lui: dreptunghiul și colțurile butonului. Spre final: fără scalare, decupată la colțurile foii.
 * `b` = cât mută deja transformul propriu al elementului (harta: translate(-50%)), ca să-l compunem corect.
 */
function morphFrames(S: Source, D: Rect, endRadius: string) {
  const s = Math.max(S.w / D.w, S.h / D.h);
  const vw = S.w / s, vh = S.h / s;
  const L = (D.w - vw) / 2;
  return [
    { translate: `${S.x - D.x - s * L}px ${S.y - D.y}px`, scale: `${s}`, clipPath: `inset(0px ${D.w - L - vw}px ${D.h - vh}px ${L}px round ${S.r / s}px)` },
    { translate: '0px 0px', scale: '1', clipPath: `inset(0px 0px 0px 0px round ${endRadius})` },
  ];
}

/**
 * Morph pe web: foaia (`zoomRef`, cu conținutul ei) crește din butonul apăsat și se strânge înapoi în el,
 * butonul și foaia trec una în alta (cross-fade) cât sunt de aceeași mărime. Pe nativ și fără apăsare: foaia urcă / apare.
 * Returnează și `fade` pentru fundalul întunecat.
 */
export function useZoom(visible: boolean, opts: { kind?: 'zoom' | 'sheet' } = {}) {
  const { kind = 'zoom' } = opts;
  const p = useRef(new Animated.Value(0)).current; // fundalul și varianta fără morph
  const zoomRef = useRef<ComponentRef<typeof View>>(null);
  const box = zoomRef; // compat
  const stage = useRef<ComponentRef<typeof View>>(null);
  const [mounted, setMounted] = useState(visible);
  const [morph, setMorph] = useState<'none' | 'hidden' | 'on'>('none'); // hidden = primul cadru, înainte de animație
  const [h, setH] = useState(900);
  const src = useRef<Source | null>(null);
  const running = useRef<Animation[]>([]);
  const first = useRef(true);
  const stop = () => { running.current.forEach((a) => a.cancel()); running.current = []; };

  useEffect(() => {
    if (first.current) { first.current = false; if (!visible) return; }
    p.stopAnimation();
    const node = () => zoomRef.current as unknown as HTMLElement | null;
    if (visible) {
      setMounted(true);
      const s = WEB && !reduce ? takeSource() : null;
      src.current = s;
      if (s) setMorph('hidden');
      Animated.timing(p, { toValue: 1, duration: 280, useNativeDriver: false }).start();
      requestAnimationFrame(() => {
        const el = node();
        if (!s || !el) {
          setMorph('none');
          if (el && WEB) setH(el.getBoundingClientRect().height);
          animate(p, 1, 'open', 0, false).start();
          return;
        }
        stop();
        // cutia părinte nu e transformată (foaia însăși poate avea încă stilul de pornire): de acolo luăm locul final
        const r = ((el.parentElement as HTMLElement | null) ?? el).getBoundingClientRect();
        const D = { x: r.left, y: r.top, w: r.width, h: r.height };
        const face = parseFloat(getComputedStyle(el).borderTopLeftRadius) > 0 ? el : ((el.firstElementChild as HTMLElement | null) ?? el);
        const fs = getComputedStyle(face);
        const R = `${fs.borderTopLeftRadius} ${fs.borderTopRightRadius} ${fs.borderBottomRightRadius} ${fs.borderBottomLeftRadius}`;
        el.style.transformOrigin = '0 0';
        const geo = el.animate(morphFrames(s, D, R), { duration: OPEN.ms, easing: OPEN.easing, fill: 'both' });
        const inF = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out', fill: 'both' });
        const outF = s.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
        running.current = [geo, inF, outF];
        setMorph('on');
        geo.finished.then(() => { geo.cancel(); inF.cancel(); }, () => {});
      });
    } else {
      const s = src.current;
      const el = node();
      const end = () => { stop(); setMorph('none'); setMounted(false); };
      Animated.timing(p, { toValue: 0, duration: 260, useNativeDriver: false }).start();
      if (WEB && s && el && s.el.isConnected && !reduce) {
        // butonul s-ar fi putut muta (scroll): ne întoarcem unde e el acum
        const now = sourceOf(s.el) ?? s;
        // cutia părinte nu e transformată (foaia însăși poate avea încă stilul de pornire): de acolo luăm locul final
        const r = ((el.parentElement as HTMLElement | null) ?? el).getBoundingClientRect();
        const D = { x: r.left, y: r.top, w: r.width, h: r.height };
        const face = parseFloat(getComputedStyle(el).borderTopLeftRadius) > 0 ? el : ((el.firstElementChild as HTMLElement | null) ?? el);
        const fs = getComputedStyle(face);
        const R = `${fs.borderTopLeftRadius} ${fs.borderTopRightRadius} ${fs.borderBottomRightRadius} ${fs.borderBottomLeftRadius}`;
        running.current.forEach((a) => a !== running.current[2] && a.cancel());
        const back = running.current[2];
        el.style.transformOrigin = '0 0';
        const geo = el.animate(morphFrames(now, D, R).reverse(), { duration: CLOSE.ms, easing: CLOSE.easing, fill: 'forwards' });
        const fadeT = Math.max(0, CLOSE.ms - 170);
        const outF = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, delay: fadeT, easing: 'ease-in', fill: 'forwards' });
        const inF = s.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, delay: fadeT, easing: 'ease-out', fill: 'backwards' });
        back?.cancel();
        running.current = [geo, outF, inF];
        geo.finished.then(() => { src.current = null; end(); }, () => {});
      } else {
        animate(p, 0, 'close', 0, false).start(({ finished }) => { if (finished) { src.current = null; end(); } });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  // demontat în mijlocul animației: butonul nu rămâne ascuns
  useEffect(() => () => stop(), []);

  const fade = p.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const zoom =
    morph === 'hidden'
      ? { opacity: 0 }
      : morph === 'on'
        ? {}
        : kind === 'sheet'
          ? { transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : h + 40, 0] }) }], opacity: reduce ? fade : 1 }
          : { opacity: fade, transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 1 : 0.94, 1] }) }] };
  return { p, box, zoomRef, stage, mounted, fade, zoom, ghost: null as ReactNode };
}

/** Modal cu fundal care se întunecă și foaia care se naște din butonul apăsat (vezi useZoom). Rămâne montat cât se închide. */
export function ZoomModal({ visible, onClose, kind = 'zoom', style, children, closeLabel = 'Închide' }: {
  visible: boolean;
  onClose: () => void;
  kind?: 'zoom' | 'sheet';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  closeLabel?: string;
  /** @deprecated forma vine acum din foaie */
  bg?: string;
  /** @deprecated forma vine acum din foaie */
  radius?: number;
}) {
  const z = useZoom(visible, { kind });
  if (!visible && !z.mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.shade, { opacity: z.fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} />
      </Animated.View>
      <View style={style} pointerEvents={visible ? 'box-none' : 'none'} accessibilityViewIsModal>
        <Animated.View ref={z.zoomRef} style={z.zoom}>{children}</Animated.View>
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
