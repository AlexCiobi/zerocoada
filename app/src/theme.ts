// Valorile fixe din docs/DESIGN.md. Nu le schimba aici, schimbă-le în DESIGN.md întâi.
// Valorile din docs/design/INTERFATA.md (v4). `colors`/`fonts` sunt aliasuri vechi, ca ecranele rămase să nu iasă din temă.
export const colors = {
  bg: '#08071A',
  surface: '#100D2A',
  surface2: '#1A1640',
  line: 'rgba(200,190,255,0.15)',
  text: '#F4F2FF',
  muted: 'rgba(232,228,255,0.66)',
  accent: '#C9BBFF',
  accentText: '#140F33',
  hot: '#FF3B30',
  ok: '#34C759',
  mid: '#FFCC00',
  bad: '#FF3B30',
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
  ink: '#08071A',
  accent: '#C9BBFF',
  onAccent: '#140F33',
  text: '#F4F2FF',
  text2: 'rgba(232,228,255,0.66)',
  text3: 'rgba(232,228,255,0.55)',
  glass: 'rgba(16,13,42,0.56)',
  glassEdge: 'rgba(200,190,255,0.15)',
  soft: '#E4DCFF',
  softBg: 'rgba(201,187,255,0.10)',
  softEdge: 'rgba(201,187,255,0.30)',
  ok: '#34C759',
  mid: '#FFCC00',
  bad: '#FF3B30',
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
