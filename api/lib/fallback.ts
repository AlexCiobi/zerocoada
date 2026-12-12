// Răspunsuri salvate pentru demo, când nici Qwen, nici Claude nu răspund.
// Textul nu are cifre: cifrele vin din fișe, calculate direct de funcția din `tool` (fără model).
import type { PlanResponse, Scenario } from '../../shared/types'

type Hit = { reply: string; tool?: { name: string; input: Record<string, unknown> } }

/** Primul cuvânt-cheie găsit în întrebare (fără diacritice, litere mici). */
const CHAT: ({ match: string[] } & Hit)[] = [
  { match: ['rece', 'baut', 'sete'], reply: 'Uite unde iei cel mai repede ceva de băut sub 15 lei.', tool: { name: 'cauta_cel_mai_rapid', input: { category: 'drink', max_price: 15 } } },
  { match: ['medic', 'doare', 'ranit', 'rau', 'lesin'], reply: 'Asta e cel mai apropiat punct medical. Dacă e grav, apasă SOS în aplicație.', tool: { name: 'cauta_cel_mai_rapid', input: { place_type: 'medical' } } },
  { match: ['toalet', 'wc', 'baie'], reply: 'Astea sunt cele mai libere toalete acum, cu drumul inclus.', tool: { name: 'cauta_cel_mai_rapid', input: { place_type: 'wc' } } },
  { match: ['bratar', 'incarc', 'topup'], reply: 'Aici îți încarci brățara cel mai repede.', tool: { name: 'cauta_cel_mai_rapid', input: { place_type: 'topup' } } },
  { match: ['vegan'], reply: 'Uite cea mai rapidă mâncare vegană.', tool: { name: 'cauta_cel_mai_rapid', input: { category: 'food', vegan: true } } },
  { match: ['mananc', 'foame', 'pizza', 'burger', 'shaorma'], reply: 'Uite unde mănânci cel mai repede acum.', tool: { name: 'cauta_cel_mai_rapid', input: { category: 'food' } } },
  { match: ['constanta'], reply: 'Asta e plecarea spre Constanța în care mai e loc.', tool: { name: 'transport', input: { destination: 'constanta' } } },
  { match: ['bucuresti'], reply: 'Asta e plecarea spre București în care mai e loc.', tool: { name: 'transport', input: { destination: 'bucuresti' } } },
  { match: ['gara', 'acasa', 'plec'], reply: 'Asta e naveta spre gară în care mai e loc. Pleacă din timp, după final se aglomerează.', tool: { name: 'transport', input: { destination: 'gara' } } },
  { match: ['canta', 'artist', 'program', 'scena'], reply: 'Uite cine cântă acum și cine urmează.', tool: { name: 'program_artisti', input: {} } },
  { match: ['apa', 'apă'], reply: 'Uite cel mai apropiat punct cu apă gratuită.', tool: { name: 'cauta_cel_mai_rapid', input: { place_type: 'water' } } },
]

const strip = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Cuvânt din întrebare -> produs din contract. */
const PROD: [RegExp, string][] = [
  [/\bber(e|i)\b/, 'bere'], [/\bcola\b/, 'cola'], [/\bfanta\b/, 'fanta'], [/\bpizz/, 'pizza'], [/\bburger/, 'burger'],
  [/\bsha?orm/, 'shaorma'], [/\bhot ?dog/, 'hotdog'], [/\bcartof/, 'cartofi'], [/\bapa (plata|minerala)|\bo apa\b|\bsticla de apa/, 'apa'],
]

export function chatFallback(question: string): Hit {
  const q = strip(question)
  const products = PROD.filter(([re]) => re.test(q)).map(([, p]) => p)
  if (products.length) {
    const names = products.join(' și ')
    return { reply: `Uite unde iei ${names} cel mai repede${products.length > 1 ? ', din același loc' : ''}.`, tool: { name: 'cauta_cel_mai_rapid', input: { products } } }
  }
  return CHAT.find((c) => c.match.some((m) => q.includes(strip(m)))) ?? { reply: 'Am o problemă de conexiune acum. Încearcă tabul Caută, merge și fără mine.' }
}

export const PLAN: Partial<Record<Scenario, PlanResponse>> = {
  rain: {
    summary: 'Ploaia împinge lumea spre locurile acoperite, unde cozile cresc cel mai repede.',
    actions: [
      { title: 'Deschide case în plus la barurile acoperite', detail: 'Mută 2 oameni de la barurile descoperite, care se golesc.' },
      { title: 'Mesaj în aplicație: pelerine și locuri acoperite libere', detail: 'Trimite spre zona food oamenii din main.' },
      { title: 'Echipă la toalete', detail: 'Pe ploaie se murdăresc mai repede, curățenie la 15 minute.' },
    ],
  },
  delay: {
    summary: 'Pauza mai lungă dintre concerte trimite toată lumea la bar și la mâncare în același timp.',
    actions: [
      { title: 'Ofertă la locurile cu mâncare mai puțin aglomerate', detail: 'Mesaj „ofertă” în aplicație pentru zona food.' },
      { title: 'Case în plus la barurile de lângă scena mare', detail: 'Coada crește cel mai repede acolo.' },
      { title: 'Anunț pe ecrane cu noua oră', detail: 'Oamenii se întorc la scenă eșalonat, nu toți odată.' },
    ],
  },
  bar_closed: {
    summary: 'Barul închis își trimite coada la cele mai apropiate baruri.',
    actions: [
      { title: 'Redirecționează din aplicație', detail: 'Aplicația arată deja barurile cu coadă mică, iar mesajul îi duce acolo.' },
      { title: 'Mută personalul barului închis', detail: 'Ajută la cel mai apropiat bar deschis.' },
      { title: 'Verifică stocul la barurile vecine', detail: 'Primesc dintr-odată mai mulți oameni.' },
    ],
  },
  finale: {
    summary: 'La final toată lumea pleacă spre porți și gară în 45 de minute.',
    actions: [
      { title: 'Deschide toate porțile', detail: 'Ieșirea pe o singură poartă blochează tot.' },
      { title: 'Navete în plus spre gară', detail: 'Primele plecări se umplu, următoarele sunt goale: mesaj cu ora recomandată.' },
      { title: 'Oamenii pe trasee spre gară', detail: 'Lumini și voluntari pe drumul spre gară.' },
    ],
  },
  heat: {
    summary: 'Căldura dublează setea: cozile cresc la apă și la băuturi.',
    actions: [
      { title: 'Puncte de apă gratuită în plus', detail: 'Pune-le lângă scena mare, unde e cea mai mare aglomerație.' },
      { title: 'Mesaj: apă gratuită la punctele de apă', detail: 'Ia presiunea de pe baruri.' },
      { title: 'Echipa medicală în alertă', detail: 'Patrulă lângă scenă pentru deshidratare.' },
    ],
  },
}

export const planFallback = (scenario: Scenario): PlanResponse =>
  PLAN[scenario] ?? { summary: 'Nu am putut genera planul acum. Cifrele din simulare sunt corecte mai sus.', actions: [] }
