// Valorile fixe din docs/DESIGN.md. Nu le schimba aici, schimbă-le în DESIGN.md întâi.
export const colors = {
  bg: '#0A0A0F',
  surface: '#15151E',
  surface2: '#1F1F2B',
  line: '#2A2A3A',
  text: '#F5F3EE',
  muted: '#9A98A8',
  accent: '#D4FF3A',
  accentText: '#0A0A0F',
  hot: '#FF3D8B',
  ok: '#3DFFA2',
  mid: '#FFC83D',
  bad: '#FF4D4D',
  me: '#3DA9FF',
} as const;

export const fonts = {
  title: 'Anton_400Regular',
  body: 'SpaceGrotesk_400Regular',
  bodyBold: 'SpaceGrotesk_600SemiBold',
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { card: 20, pill: 999, field: 14 } as const;

// ---------- v4 (docs/design/INTERFATA.md): deocamdată doar Caută și rezultatele ----------
export const v4 = {
  ink: '#08071A',
  accent: '#C9BBFF',
  onAccent: '#140F33',
  text: '#F4F2FF',
  text2: 'rgba(232,228,255,0.66)',
  text3: 'rgba(232,228,255,0.42)',
  glass: 'rgba(16,13,42,0.56)',
  glassEdge: 'rgba(200,190,255,0.15)',
  soft: '#E4DCFF',
  softBg: 'rgba(201,187,255,0.10)',
  softEdge: 'rgba(201,187,255,0.30)',
  ok: '#7EE8B5',
  mid: '#F5D27A',
  bad: '#F59AB0',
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
