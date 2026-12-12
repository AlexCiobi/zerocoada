import type Anthropic from '@anthropic-ai/sdk'
import { ask, textOf, type MsgParam } from '../../../lib/claude'
import { TOOLS, runTool, hhmm, type Ctx } from '../../../lib/tools'
import { simNow, json, bad } from '../../../lib/db'
import { chatFallback } from '../../../lib/fallback'
import type { ChatRequest, ChatResponse } from '../../../../shared/types'

export const maxDuration = 30

const SYSTEM = `Ești asistentul ZeroCoadă dintr-un festival mare de pe litoral, noaptea.
Răspunzi în română, scurt: maximum 2 propoziții. Detaliile (timpi, prețuri, trasee) apar oricum în fișele de sub mesaj, nu le înșira pe toate.
Pentru orice timp, coadă, preț, meniu, artist sau plecare chemi o funcție. Nu inventa cifre și nu ghici.
Id-uri de locuri: bar-1..bar-6, food-1..food-4, wc-1..wc-4, water-1..water-3, topup-1..topup-2, gate-a..gate-c, med-1, stage-main, stage-2, station.
„Ceva rece / de băut” = category drink. „Ceva de mâncare” = category food. Mai multe produse în același loc = products cu toate.
Dacă omul spune o problemă (nu curge apa, s-a terminat ceva, e murdar), folosești raporteaza.
Dacă cineva e rănit sau pierdut, îi spui să apese butonul SOS din aplicație și îi dai cel mai apropiat punct medical.`

const MAX_STEPS = 5

export async function POST(req: Request) {
  let body: ChatRequest
  try { body = await req.json() } catch { return bad('JSON invalid') }
  if (!Array.isArray(body.messages) || !body.messages.length || !body.position) return bad('lipsesc messages sau position')

  const now = await simNow()
  const ctx: Ctx = { userId: body.user_id ?? 'anon', position: body.position, now, cards: [] }
  const messages: MsgParam[] = body.messages.slice(-12).map((m) => ({ role: m.role, content: String(m.content) }))
  const lastUser = body.messages[body.messages.length - 1]?.content ?? ''

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const res = await ask({
        max_tokens: 4000,
        system: `${SYSTEM}\nOra festivalului acum: ${hhmm(now)}.`,
        tools: TOOLS,
        messages,
      })
      if (res.stop_reason === 'refusal') return json({ reply: 'Nu te pot ajuta cu asta. Întreabă-mă de mâncare, băutură, toalete, artiști sau transport.', cards: ctx.cards } satisfies ChatResponse)
      const calls = res.content.filter((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === 'tool_use')
      if (res.stop_reason !== 'tool_use' || !calls.length) {
        return json({ reply: textOf(res.content) || 'Gata, uite ce am găsit.', cards: ctx.cards } satisfies ChatResponse)
      }
      messages.push({ role: 'assistant', content: res.content })
      // Toate rezultatele într-un singur mesaj (apeluri paralele).
      const results = await Promise.all(calls.map(async (c) => {
        try {
          return { type: 'tool_result' as const, tool_use_id: c.id, content: await runTool(c.name, (c.input ?? {}) as Record<string, unknown>, ctx) }
        } catch (e) {
          return { type: 'tool_result' as const, tool_use_id: c.id, content: `Eroare: ${(e as Error).message}`, is_error: true }
        }
      }))
      messages.push({ role: 'user', content: results })
    }
    return json({ reply: 'Uite ce am găsit.', cards: ctx.cards } satisfies ChatResponse)
  } catch (e) {
    console.error('chat', e)
    // Modelul nu răspunde: întoarcem răspunsul salvat dinainte (sau fișele deja calculate).
    return json(chatFallback(lastUser, ctx.cards))
  }
}
