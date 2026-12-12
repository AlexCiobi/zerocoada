import { ask, textOf } from '../../../lib/claude'
import { localChat, hasLocal } from '../../../lib/llm'
import { planFallback } from '../../../lib/fallback'
import { json, bad } from '../../../lib/db'
import type { PlanRequest, PlanResponse } from '../../../../shared/types'

export const maxDuration = 30

const SYSTEM = `Ești copilotul organizatorului unui festival mare. Primești rezultatul unei simulări (cifre calculate de simulator) pentru un scenariu.
Scrii în română un rezumat de o propoziție și 3-5 acțiuni concrete pe care echipa le poate face în 15 minute.
Fiecare acțiune e legată de un loc din per_place (pune place_id) sau de o plecare din transport. Folosești doar cifrele primite, nu inventezi altele.`

const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['summary', 'actions'],
  properties: {
    summary: { type: 'string' },
    actions: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['title', 'detail'],
        properties: { title: { type: 'string' }, detail: { type: 'string' }, place_id: { type: 'string' } },
      },
    },
  },
}

export async function POST(req: Request) {
  let b: PlanRequest
  try { b = await req.json() } catch { return bad('JSON invalid') }
  if (!b.scenario || !b.result) return bad('lipsesc scenario sau result')
  const input = `Scenariu: ${b.scenario}\nRezultat simulare:\n${JSON.stringify(b.result)}`
  if (hasLocal()) {
    try {
      const r = await localChat([
        { role: 'system', content: `${SYSTEM}\nRăspunzi DOAR cu JSON: {"summary": string, "actions": [{"title": string, "detail": string, "place_id"?: string}]}` },
        { role: 'user', content: input },
      ], { json: true, timeoutMs: 40_000 })
      const plan = JSON.parse(r.content) as PlanResponse
      if (plan.summary && Array.isArray(plan.actions)) return json(plan)
    } catch (e) { console.error('plan local', e) }
  }
  try {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error('fără cheie Anthropic')
    const res = await ask({
      max_tokens: 4000,
      system: SYSTEM,
      messages: [{ role: 'user', content: input }],
      output_config: { format: { type: 'json_schema', schema: SCHEMA } },
    })
    return json(JSON.parse(textOf(res.content)) as PlanResponse)
  } catch (e) {
    console.error('plan', e)
    return json(planFallback(b.scenario))
  }
}
