// Toate culorile hărții, într-un singur loc. Se potrivesc cu aplicația: negru, alb și verde, fără mov.
// Stil Apple Maps dark: mat, aproape negru, culoarea apare doar unde înseamnă ceva (coada, locul selectat, traseul).
export const THEME = {
  // fundal și teren: gri aproape negru, neutru
  bg: '#050605',
  ground: '#0B0C0B',        // terenul festivalului, abia mai deschis
  zone: '#111311',          // zonele cu public
  path: '#1C1E1C',          // aleile
  water: '#070908',
  // clădiri și decor: gri mat neutru; pereți mai închiși, acoperișuri deschise, volumele se citesc din contrast
  building: '#555855', building2: '#3A3C3A', buildingLight: '#B4B7B4', canopy: '#8A8D8A', steel: '#2E302E', closed: '#262826',
  // pereți gri (aceiași peste tot), acoperișul poartă culoarea categoriei: pastel, aceeași luminozitate, fără mov
  kinds: {
    'stage-main': { wall: '#2E302E', roof: '#9A9D9A', trim: '#C9CCC9' },
    'stage-small': { wall: '#2E302E', roof: '#6E8C94', trim: '#A3BCC2' },
    bar: { wall: '#3A3C3A', roof: '#B07C7C', trim: '#D4A9A9' },
    food: { wall: '#3A3C3A', roof: '#A88A64', trim: '#D2B892' },
    wc: { wall: '#3A3C3A', roof: '#6A86A4', trim: '#A3B8CE' },
    water: { wall: '#3A3C3A', roof: '#5E929E', trim: '#9CC4CC' },
    topup: { wall: '#3A3C3A', roof: '#8E9670', trim: '#BCC29E' },
    gate: { wall: '#3A3C3A', roof: '#6E716E', trim: '#A9ACA9' },
    medical: { wall: '#C8CAC6', roof: '#E8EAE6', trim: '#FF3B30' },
    station: { wall: '#3A3C3A', roof: '#7E817E', trim: '#B3B6B3' },
  } as Record<string, { wall: string; roof: string; trim: string }>,
  cars: ['#3A3F4C', '#6B6F7A', '#9A9CA3', '#2A2C33', '#5A3A3A', '#3A4A5E', '#C9C9CC'],
  tree: '#4F7A63',          // verde de brad, ușor stins
  // text și sticlă
  text: '#F6F7F4', text2: 'rgba(246,247,244,0.66)', text3: 'rgba(246,247,244,0.5)', muted: '#6C706C',
  halo: 'rgba(5,6,5,0.9)',
  glass: 'rgba(18,20,18,0.5)', glassSolid: 'rgba(18,20,18,0.94)', glassEdge: 'rgba(255,255,255,0.12)', line: 'rgba(255,255,255,0.08)',
  // accent (selecție, traseu, buton principal): verdele aplicației
  accent: '#00E05A', onAccent: '#001A0A',
  // cozile: semafor clar (culorile de sistem Apple) și poziția mea
  ok: '#34C759', mid: '#FFCC00', bad: '#FF3B30', me: '#3DA9FF',
  // mulțimea: gri deschis spre alb
  crowdCalm: '#9A9D9A', crowdDense: '#F2F3F0',
  // prietenii: aceeași luminozitate, departe de albastrul meu, de verdele accentului și de semaforul cozilor
  friends: ['#FF9F80', '#6FD6B3', '#F4C66A', '#F08DB8', '#7CCBE0', '#D9D9D4'],
}
