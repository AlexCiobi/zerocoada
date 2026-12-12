// Răspunsuri salvate pentru demo, când modelul nu răspunde (fără internet sau fără credit).
// TODO (TASKS-1, P1): completează CHAT cu cele 5 întrebări de demo și PLAN cu cele 5 scenarii, din răspunsuri reale bune.
import type { Card, ChatResponse, PlanResponse, Scenario } from '../../shared/types'

/** Cheie = cuvânt din întrebare (fără diacritice, litere mici). */
const CHAT: { match: string; reply: string }[] = [
  // { match: 'rece', reply: 'Cel mai repede iei o cola la Bar 3, în 6 minute.' },
]

const strip = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function chatFallback(question: string, cards: Card[]): ChatResponse {
  const q = strip(question)
  const hit = CHAT.find((c) => q.includes(c.match))
  return { reply: hit?.reply ?? 'Am o problemă de conexiune acum. Încearcă tabul Caută, merge și fără mine.', cards }
}

export const PLAN: Partial<Record<Scenario, PlanResponse>> = {
  // rain: { summary: '...', actions: [...] },
}

export const planFallback = (scenario: Scenario): PlanResponse =>
  PLAN[scenario] ?? { summary: 'Nu am putut genera planul acum. Cifrele din simulare sunt corecte mai sus.', actions: [] }
