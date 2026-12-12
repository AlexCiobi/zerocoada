// Valorile fixe din docs/DESIGN.md. Nu le schimba aici, schimbă-le în DESIGN.md întâi.
// Valorile din docs/design/INTERFATA.md (v4). `colors`/`fonts` sunt aliasuri vechi, ca ecranele rămase să nu iasă din temă.
export const colors = {
  bg: '#050605',
  surface: '#121412',
  surface2: '#1C1F1C',
  line: 'rgba(255,255,255,0.15)',
  text: '#F6F7F4',
  muted: 'rgba(246,247,244,0.66)',
  accent: '#34C77B',
  accentText: '#04150B',
  hot: '#FF3B30',
  ok: '#34C77B',
  mid: '#F2D16B',
  bad: '#FF7A6E',
  me: '#3DA9FF',
} as const;

export const fonts = {
  title: 'BricolageGrotesque_800ExtraBold',
  body: 'DMSans_400Regular',
  bodyBold: 'DMSans_700Bold',
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { card: 28, pill: 999, field: 16 } as const;

// ---------- v4 (docs/design/INTERFATA.md): deocamdată doar Caută și rezultatele ----------
export const v4 = {
  ink: '#050605',
  accent: '#34C77B',
  onAccent: '#04150B',
  text: '#F6F7F4',
  text2: 'rgba(246,247,244,0.66)',
  text3: 'rgba(246,247,244,0.55)',
  glass: 'rgba(18,20,18,0.56)',
  glassEdge: 'rgba(255,255,255,0.15)',
  soft: '#FFFFFF',
  softBg: 'rgba(255,255,255,0.06)',
  softEdge: 'rgba(255,255,255,0.16)',
  /** marginea cardului ales / primul rezultat: alb mai aprins, nu verde */
  edgeStrong: 'rgba(255,255,255,0.34)',
  ok: '#34C77B',
  mid: '#F2D16B',
  bad: '#FF7A6E',
  me: '#3DA9FF',
} as const;

export const v4fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  body: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  bold: 'DMSans_700Bold',
} as const;

/** Pragurile cozii (ok sub 5, mid 5-12, bad peste 12) în culorile v4. */
export const v4queue = { ok: v4.ok, mid: v4.mid, bad: v4.bad } as const;
