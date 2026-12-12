// Toate culorile hărții, într-un singur loc. Pornesc de la tokenii aplicației (docs/design/INTERFATA.md, app/src/theme.ts).
// Stil Apple Maps dark: mat, aproape negru, culoarea apare doar unde înseamnă ceva (coada, locul selectat, traseul).
export const THEME = {
  // fundal și teren
  bg: '#08071A',            // = ink din aplicație
  ground: '#0D0C1F',        // terenul festivalului, abia mai deschis
  zone: '#100F24',          // zonele cu public
  path: '#1E1D32',          // aleile
  water: '#0A0A22',
  // clădiri și decor: gri mat neutru
  building: '#4A4956', building2: '#3C3B47', buildingLight: '#8D8C99', canopy: '#5A5966', steel: '#2E2D38', closed: '#26252F',
  paint: ['#55545F', '#4B4A55', '#605F6A', '#45444E'],
  tree: '#34443E',          // verde-gri închis, desaturat
  // text și sticlă
  text: '#F4F2FF', text2: 'rgba(232,228,255,0.66)', text3: 'rgba(232,228,255,0.42)', muted: '#6E6B85',
  halo: 'rgba(8,7,26,0.9)',
  glass: 'rgba(16,13,42,0.56)', glassSolid: 'rgba(16,13,42,0.94)', glassEdge: 'rgba(200,190,255,0.15)', line: 'rgba(200,190,255,0.10)',
  // accent (selecție, traseu, buton principal)
  accent: '#C9BBFF', onAccent: '#140F33',
  // cozile: semafor clar (culorile de sistem Apple) și poziția mea
  ok: '#34C759', mid: '#FFCC00', bad: '#FF3B30', me: '#3DA9FF',
  // mulțimea: deschisă la culoare, fără roz
  crowdCalm: '#8E8AA6', crowdDense: '#E8E4FF',
}
