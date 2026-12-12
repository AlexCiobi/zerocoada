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
  // pereți mai închiși, acoperișuri deschise: volumele se citesc din contrast, nu din culoare; o nuanță rece de lila ca la fundal
  building: '#5E5B72', building2: '#43405A', buildingLight: '#B9B6C8', canopy: '#9592A8', steel: '#34314A', closed: '#2A2838',
  // o singură familie: pereți ardezie (aceiași peste tot), acoperișul poartă culoarea categoriei,
  // toate nuanțele cu aceeași luminozitate și saturație mică, ca la categoriile din Apple Maps; detaliul = acoperișul mai deschis
  kinds: {
    'stage-main': { wall: '#2C2A3E', roof: '#4A4570', trim: '#8C85B8' },
    'stage-small': { wall: '#2C2A3E', roof: '#4A6678', trim: '#86A3B5' },
    bar: { wall: '#3A3850', roof: '#9A7080', trim: '#C9A6B2' },
    food: { wall: '#3A3850', roof: '#A88A64', trim: '#D2B892' },
    wc: { wall: '#3A3850', roof: '#6A86A4', trim: '#A3B8CE' },
    water: { wall: '#3A3850', roof: '#5E929E', trim: '#9CC4CC' },
    topup: { wall: '#3A3850', roof: '#837AAE', trim: '#B5AED6' },
    gate: { wall: '#3A3850', roof: '#6E6A88', trim: '#A9A5C2' },
    medical: { wall: '#C8C4D6', roof: '#E6E3EE', trim: '#FF3B30' },
    station: { wall: '#3A3850', roof: '#7E7994', trim: '#B3AEC6' },
  } as Record<string, { wall: string; roof: string; trim: string }>,
  cars: ['#3A3F4C', '#6B6F7A', '#9A9CA3', '#2A2C33', '#5A3A3A', '#3A4A5E', '#C9C9CC'],
  tree: '#4F7A63',          // verde de brad, ușor stins
  // text și sticlă
  text: '#F4F2FF', text2: 'rgba(232,228,255,0.66)', text3: 'rgba(232,228,255,0.55)', muted: '#6E6B85',
  halo: 'rgba(8,7,26,0.9)',
  glass: 'rgba(16,13,42,0.56)', glassSolid: 'rgba(16,13,42,0.94)', glassEdge: 'rgba(200,190,255,0.15)', line: 'rgba(200,190,255,0.10)',
  // accent (selecție, traseu, buton principal)
  accent: '#C9BBFF', onAccent: '#140F33',
  // cozile: semafor clar (culorile de sistem Apple) și poziția mea
  ok: '#34C759', mid: '#FFCC00', bad: '#FF3B30', me: '#3DA9FF',
  // mulțimea: deschisă la culoare, fără roz
  crowdCalm: '#8E8AA6', crowdDense: '#E8E4FF',
}
