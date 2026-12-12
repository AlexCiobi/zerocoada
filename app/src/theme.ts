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
