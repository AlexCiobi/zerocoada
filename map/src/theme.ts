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
  // culori mate, calde și reci, ca la o machetă de arhitect: fiecare tip de loc are paleta lui (perete, acoperiș, detaliu)
  kinds: {
    'stage-main': { wall: '#2E2948', roof: '#3A3468', trim: '#C9BBFF' },
    'stage-small': { wall: '#2E4858', roof: '#4E8FAA', trim: '#9ED3E6' },
    bar: { wall: '#6A3C4A', roof: '#C46E76', trim: '#E8A9A0' },
    food: { wall: '#5E4634', roof: '#D99A55', trim: '#F0C987' },
    wc: { wall: '#3C5268', roof: '#7EA8CC', trim: '#BFD7EA' },
    water: { wall: '#2C566A', roof: '#5CB2D2', trim: '#A6DDF0' },
    topup: { wall: '#463A6A', roof: '#9784DE', trim: '#C9BBFF' },
    gate: { wall: '#3A3852', roof: '#8C86B4', trim: '#C9BBFF' },
    medical: { wall: '#CFCBDC', roof: '#EFEDF5', trim: '#FF3B30' },
    station: { wall: '#4E4A60', roof: '#9A94AE', trim: '#D8D2E8' },
  } as Record<string, { wall: string; roof: string; trim: string }>,
  // food truck-uri, corturi: fiecare altă culoare
  paint: ['#D9824B', '#4FA3A5', '#E0B44C', '#9C6FD1', '#5E9BD6', '#D96A7B', '#6DBA8A'],
  tents: ['#7A5A48', '#3F6A6C', '#7C6A3E', '#5E4C7E', '#465E7E', '#7A4A56', '#4A6E58'], // campingul: aceleași nuanțe, mai stinse
  cars: ['#3A3F4C', '#6B6F7A', '#9A9CA3', '#2A2C33', '#5A3A3A', '#3A4A5E', '#C9C9CC'],
  tree: '#4F7A63',          // verde de brad, ușor stins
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
