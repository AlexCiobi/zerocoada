import { useEffect, useReducer, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Dimensions, Modal, Platform, Pressable, StyleSheet, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';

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

// ---------- morph: ca deschiderea / închiderea unei aplicații în iOS ----------
// Butonul e „iconița”: foaia crește din el (scalată uniform, tăiată în forma lui, colțurile scad), iconița se topește în ea.
// La închidere: foaia se strânge înapoi în buton, iconița reapare peste ea, o sărire mică la capăt.
type Rect = { x: number; y: number; w: number; h: number };
type Source = Rect & { r: number; el: HTMLElement };
let last: { t: number; el: HTMLElement | null } | null = null;
/** Pe nativ nu avem forma butonului: foaia doar apare. Păstrat ca API pentru apelanți. */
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
  return l?.el?.isConnected && Date.now() - l.t < 1500 ? sourceOf(l.el) : null; // deschis din cod: fără morph
}

/** Arcul din SwiftUI (response, dampingFraction), eșantionat în linear() pentru Web Animations. */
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
const OPEN = springEasing(0.5, 0.84); // aplicația se deschide din iconiță: aproape fără sărire
const CLOSE = springEasing(0.44, 0.86); // se strânge în iconiță și se așază cu o sărire mică

// Ca la iOS când închizi o aplicație: foaia întreagă se micșorează uniform până la lățimea butonului,
// iar o mască o taie în forma lui (colțurile cresc). Coordonate în interiorul foii (D), origine 0 0.
function iconFrame(S: Source, D: Rect) {
  const k = Math.max(S.w / D.w, S.h / D.h);
  const ix = (D.w - S.w / k) / 2, iy = (D.h - S.h / k) / 2;
  return { transform: `translate(${S.x - D.x - ix * k}px, ${S.y - D.y - iy * k}px) scale(${k})`, clipPath: `inset(${iy}px ${ix}px round ${S.r / k}px)` };
}
// „Iconița”: o copie a butonului peste foaie, care se topește în aplicație (deschidere) sau reapare (închidere).
function iconGhost(s: Source) {
  const g = s.el.cloneNode(true) as HTMLElement;
  Object.assign(g.style, { position: 'fixed', left: `${s.x}px`, top: `${s.y}px`, width: `${s.w}px`, height: `${s.h}px`, margin: '0', zIndex: '2147483647', pointerEvents: 'none', transformOrigin: '0 0', boxSizing: 'border-box', visibility: 'visible' });
  g.setAttribute('aria-hidden', 'true');
  document.body.appendChild(g);
  return g;
}
const ghostAt = (S: Rect, D: Rect) => `translate(${D.x - S.x}px, ${D.y - S.y}px) scale(${D.w / S.w}, ${D.h / S.h})`;
const full = (el: HTMLElement) => ({ transform: 'translate(0px, 0px) scale(1)', clipPath: `inset(0px 0px round ${radiusOf(el)})` });

function radiusOf(el: HTMLElement) {
  const face = parseFloat(getComputedStyle(el).borderTopLeftRadius) > 0 ? el : ((el.firstElementChild as HTMLElement | null) ?? el);
  const fs = getComputedStyle(face);
  return `${fs.borderTopLeftRadius} ${fs.borderTopRightRadius} ${fs.borderBottomRightRadius} ${fs.borderBottomLeftRadius}`;
}

/**
 * kind 'zoom' / 'sheet': foaia stă unde e (jos / pe tot ecranul), forma ei crește din butonul apăsat.
 * kind 'popover': foaia se pune lângă butonul apăsat (meniu), `anchor` = poziția ei.
 * Fără apăsare, pe nativ sau cu „Reducere mișcare”: foaia urcă de jos (sheet) sau apare.
 */
export function useZoom(visible: boolean, opts: { kind?: 'zoom' | 'sheet' | 'popover' } = {}) {
  const { kind = 'zoom' } = opts;
  const p = useRef(new Animated.Value(0)).current; // fundalul întunecat și varianta fără morph
  const zoomRef = useRef<ComponentRef<typeof View>>(null);
  const [mounted, setMounted] = useState(visible);
  const [morph, setMorph] = useState<'none' | 'hidden' | 'on'>('none');
  const [anchor, setAnchor] = useState<{ top: number; left: number; width: number } | null>(null);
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
      if (kind === 'popover') {
        const W = Dimensions.get('window').width;
        const width = Math.min(W - 16, 414);
        const ref = s ?? { x: W - 60, y: 100, w: 44, h: 44 };
        // meniul se lipește de butonul apăsat: de marginea lui din stânga sau din dreapta, după partea ecranului
        const left = ref.x + ref.w / 2 < W / 2 ? ref.x - 4 : ref.x + ref.w + 4 - width;
        setAnchor({ top: Math.max(8, ref.y - 4), left: Math.min(Math.max(8, left), W - width - 8), width });
      }
      if (s) setMorph('hidden');
      Animated.timing(p, { toValue: 1, duration: 260, useNativeDriver: false }).start();
      // două cadre: foaia e montată și pusă la locul ei (și lângă buton, la popover) înainte s-o măsurăm
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const el = node();
        if (!s || !el) {
          setMorph('none');
          if (el && WEB) setH(el.getBoundingClientRect().height);
          animate(p, 1, 'open', 0, false).start();
          return;
        }
        stop();
        el.style.visibility = '';
        const r = ((el.parentElement as HTMLElement | null) ?? el).getBoundingClientRect();
        const D = { x: r.left, y: r.top, w: r.width, h: r.height };
        const g = iconGhost(s);
        s.el.style.visibility = 'hidden'; // ca la iOS: locul iconiței rămâne gol cât e aplicația deschisă
        el.style.transformOrigin = '0 0';
        const o = { duration: OPEN.ms, easing: OPEN.easing, fill: 'both' as const };
        running.current = [
          el.animate([iconFrame(s, D), full(el)], o),
          g.animate([{ transform: 'none' }, { transform: ghostAt(s, D) }], o),
          g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 40, easing: 'ease-out', fill: 'both' }),
        ];
        const done = running.current;
        setMorph('on');
        done[0].finished.finally(() => g.remove()).catch(() => {});
        Promise.all(done.map((a) => a.finished)).then(() => done.forEach((a) => a.cancel()), () => {});
      }));
    } else {
      const s = src.current;
      const el = node();
      Animated.timing(p, { toValue: 0, duration: 240, useNativeDriver: false }).start();
      let g: HTMLElement | null = null;
      const end = () => {
        // ascundem foaia ÎNAINTE să scoatem animațiile: altfel apare un cadru întreagă (clipirea de la final)
        if (el) el.style.visibility = 'hidden';
        if (s) s.el.style.visibility = '';
        g?.remove();
        stop();
        src.current = null;
        setMorph('none');
        setMounted(false);
      };
      if (WEB && s && el && s.el.isConnected && !reduce) {
        stop();
        const r = ((el.parentElement as HTMLElement | null) ?? el).getBoundingClientRect();
        const D = { x: r.left, y: r.top, w: r.width, h: r.height };
        const S = sourceOf(s.el) ?? s; // butonul s-ar fi putut muta (scroll)
        g = iconGhost({ ...S, el: s.el });
        el.style.transformOrigin = '0 0';
        const o = { duration: CLOSE.ms, easing: CLOSE.easing, fill: 'forwards' as const };
        const geo = el.animate([full(el), iconFrame(S, D)], o);
        running.current = [
          geo,
          g.animate([{ transform: ghostAt(S, D) }, { transform: 'none' }], o),
          // iconița reapare peste aplicația care se strânge, apoi aplicația dispare sub ea
          g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, delay: 70, easing: 'ease-in-out', fill: 'both' }),
          el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, delay: 220, easing: 'linear', fill: 'forwards' }),
        ];
        geo.finished.then(end, () => {});
      } else {
        animate(p, 0, 'close', 0, false).start(({ finished }) => finished && end());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  useEffect(() => () => { stop(); if (src.current) src.current.el.style.visibility = ''; }, []);

  const fade = p.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const zoom =
    morph === 'hidden'
      ? { opacity: 0 }
      : morph === 'on'
        ? {}
        : kind === 'sheet'
          ? { transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : h + 40, 0] }) }], opacity: reduce ? fade : 1 }
          : { opacity: fade, transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 1 : 0.94, 1] }) }] };
  return { p, zoomRef, mounted, fade, zoom, anchor };
}

/**
 * Modal cu foaia care se deschide din butonul apăsat (vezi useZoom). Rămâne montat cât se închide.
 * popover = meniu lângă buton, fundal abia întunecat (ca meniurile iOS); sheet / zoom = foaie, fundal întunecat.
 */
export function ZoomModal({ visible, onClose, kind = 'zoom', style, children, closeLabel = 'Închide' }: {
  visible: boolean;
  onClose: () => void;
  kind?: 'zoom' | 'sheet' | 'popover';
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
  const pos = kind === 'popover' ? [styles.pop, z.anchor ?? { top: 100, left: 8, right: 8 }] : style;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, kind === 'popover' ? styles.shadeLight : styles.shade, { opacity: z.fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} />
      </Animated.View>
      <View style={[pos, kind === 'popover' ? style : null]} pointerEvents={visible ? 'box-none' : 'none'} accessibilityViewIsModal>
        <Animated.View ref={z.zoomRef} style={z.zoom}>{children}</Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { backgroundColor: 'rgba(2,3,2,0.6)' },
  shadeLight: { backgroundColor: 'rgba(2,3,2,0.28)' },
  pop: { position: 'absolute' },
});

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
