import { useEffect, useRef, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  API_URL, MAP_URL, SCENARIOS, clock, db, requestRun,
  type CompareResult, type ForwardResult, type Plan, type Scenario, type SimState,
} from './lib'
import { OpsPanel, usePlaces } from './Ops'

const MOCK_STATE: SimState = {
  id: 1, running: true, mode: 'app', adoption: 0.7, speed: 60, scenario: 'none', reset_requested: false,
  sim_time: '2027-07-10T22:40:00+03:00', avg_wait_min: 8.8, redirected: 1240, leaving_30: 0,
}
const mockCurve = (k: number) => Array.from({ length: 49 }, (_, i) => ({
  t: new Date(Date.parse('2027-07-10T20:00:00+03:00') + i * 600_000).toISOString(),
  avg_wait: +Math.max(0, k * (Math.sin(i / 4) + 1.2) * (i / 48 + 0.2)).toFixed(1),
}))
const NO_SIM = 'Simulatorul nu a răspuns. Pornește-l pe laptop: în folderul sim, npm run dev.'
type Control = Partial<Pick<SimState, 'running' | 'mode' | 'adoption' | 'speed' | 'scenario' | 'reset_requested'>>

export default function App() {
  const [st, setSt] = useState<SimState | null>(db ? null : MOCK_STATE)
  const [orders, setOrders] = useState(db ? 0 : 57)
  const [places, setPlaces] = usePlaces()
  const [adopt, setAdopt] = useState<number | null>(null)
  const [ctlErr, setCtlErr] = useState('')

  // simulatorul e „viu” dacă ceasul a avansat în ultimele 4 secunde
  const lastTick = useRef(0)
  const [, setNow] = useState(0)
  useEffect(() => { const iv = setInterval(() => setNow(n => n + 1), 1000); return () => clearInterval(iv) }, [])
  useEffect(() => { lastTick.current = Date.now() }, [st?.sim_time])
  const alive = !db || (!!st?.running && Date.now() - lastTick.current < 5000)

  // harta trimite `ready` când s-a încărcat (contract, secțiunea 6); până atunci arătăm de ce lipsește
  const [mapReady, setMapReady] = useState(false)
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.data?.source === 'zerocoada' && e.data?.type === 'ready') setMapReady(true) }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])

  const prevAvg = useRef<number | null>(null)
  const [better, setBetter] = useState(false)
  useEffect(() => {
    if (!st) return
    if (prevAvg.current != null && st.avg_wait_min !== prevAvg.current) setBetter(st.avg_wait_min < prevAvg.current)
    prevAvg.current = st.avg_wait_min
  }, [st?.avg_wait_min])

  useEffect(() => {
    if (!db) return
    const c = db
    c.from('sim_state').select('*').eq('id', 1).single().then(r => { if (r.data) { setSt(r.data); lastTick.current = 0 } })
    const ch = c.channel('panou-sim').on('postgres_changes', { event: '*', schema: 'public', table: 'sim_state' }, p => setSt(p.new as SimState)).subscribe()
    const countOrders = () => c.from('orders').select('id', { count: 'exact', head: true }).then(r => setOrders(r.count ?? 0))
    countOrders()
    const iv = setInterval(countOrders, 5000)
    return () => { c.removeChannel(ch); clearInterval(iv) }
  }, [])

  // panoul scrie în sim_state doar coloanele lui
  const control = async (patch: Control) => {
    setCtlErr('')
    if (patch.running || patch.reset_requested) lastTick.current = Date.now() // îi dăm timp simulatorului să răspundă
    setSt(s => (s ? { ...s, ...patch } : s))
    if (db) { const r = await db.from('sim_state').update(patch).eq('id', 1); if (r.error) setCtlErr(`Comanda nu a ajuns: ${r.error.message}`) }
  }
  const commitAdopt = () => { if (adopt != null) { control({ adoption: adopt }); setAdopt(null) } }

  // ---------- fără vs cu aplicația ----------
  const [cmp, setCmp] = useState<CompareResult | null>(null)
  const [cmpState, setCmpState] = useState<{ busy?: boolean; err?: string }>({})
  const runCompare = async () => {
    setCmpState({ busy: true })
    try {
      setCmp(db ? await requestRun<CompareResult>({ kind: 'compare', scenario: 'none', minutes: 480, params: { adoption: st?.adoption ?? 0.7 } }) : { no_app: mockCurve(14), app: mockCurve(4), adoption: 0.7 })
      setCmpState({})
    } catch (e: any) { setCmpState({ err: e.message === 'simulatorul nu a răspuns' ? NO_SIM : e.message }) }
  }
  const chart = cmp ? cmp.no_app.map((p, i) => ({ t: clock(p.t), fara: p.avg_wait, cu: cmp.app[i]?.avg_wait })) : []

  // ---------- ce se întâmplă dacă ----------
  const bars = places.filter(p => p.type === 'bar').sort((a, b) => a.id.localeCompare(b.id, 'ro', { numeric: true }))
  const [barId, setBarId] = useState('bar-2')
  const [busy, setBusy] = useState<Scenario | null>(null)
  const [what, setWhat] = useState<{ scenario: Scenario; fwd?: ForwardResult; plan?: Plan; err?: string; planErr?: string } | null>(null)
  const placeName = (id: string) => places.find(p => p.id === id)?.name ?? id
  const runWhatIf = async (scenario: Scenario) => {
    setBusy(scenario); setWhat({ scenario })
    let fwd: ForwardResult
    try {
      fwd = db
        ? await requestRun<ForwardResult>({ kind: 'forward', scenario, minutes: 30, params: scenario === 'bar_closed' ? { place_id: barId } : {} })
        : { before: { avg_wait_min: 8.8, max_wait_min: 15, worst_place_id: 'food-4', people_leaving_30: 0 }, after: { avg_wait_min: 21, max_wait_min: 43, worst_place_id: 'food-1', people_leaving_30: 0 }, per_place: [], transport: [] }
    } catch (e: any) { setWhat({ scenario, err: e.message === 'simulatorul nu a răspuns' ? NO_SIM : e.message }); setBusy(null); return }
    setWhat({ scenario, fwd })
    setBusy(null)
    try {
      let plan: Plan
      if (db) {
        const r = await fetch(`${API_URL}/api/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenario, result: fwd }) })
        if (!r.ok) throw new Error(String(r.status))
        plan = await r.json()
      } else plan = { summary: 'Mod demo: planul vine de la API când e conectat.', actions: [{ title: 'Deschide 2 case la Mâncare 3', detail: 'E acoperit și are coadă mică.', place_id: 'food-3' }] }
      setWhat({ scenario, fwd, plan })
    } catch {
      setWhat({ scenario, fwd, planErr: `Planul nu a venit: API-ul nu răspunde la ${API_URL}/api/plan. Cifrele de mai sus sunt corecte.` })
    }
  }
  const label = (s: Scenario) => SCENARIOS.find(x => x.id === s)?.label ?? s

  const statusText = !db ? 'Mod demo, fără bază' : !st ? 'Mă conectez…' : !st.running ? 'Simulator oprit' : alive ? 'Simulator activ' : 'Simulatorul nu răspunde'

  return (
    <div className="app">
      <main className="main">
        <div className="left">
          <div className="map">
            <iframe src={`${MAP_URL}?mode=admin`} title="Harta festivalului" style={{ visibility: mapReady ? 'visible' : 'hidden' }} />
            {!mapReady && (
              <div className="map-wait">
                <div className="title">Harta</div>
                <p className="hint">Apare aici când se încarcă de la {MAP_URL}. Dacă nu apare, harta nu e publicată încă.</p>
              </div>
            )}
          </div>
        </div>

        <aside className="right">
          <div className="panel-head">
            <h1 className="title" aria-label="Ora festivalului">Panou · {clock(st?.sim_time)}</h1>
            <div className={`status ${db && st?.running && !alive ? 'stale' : ''}`}>
              <span className={`dot ${!db ? '' : alive ? 'on' : st?.running ? 'off' : ''}`} />
              <span>{statusText}{db && st?.running && !alive && <small>Pornește-l: în folderul sim, npm run dev</small>}</span>
            </div>
          </div>
          {!db && <span className="mock">Mod demo: cifrele sunt false până pui cheile Supabase în dashboard/.env.</span>}
          <div className="kpis">
            <div className="card"><div className="label">Coada medie</div><div className={`big ${better ? 'good' : ''}`}>{st ? Math.round(st.avg_wait_min) : '–'}<small>min</small></div></div>
            <div className="card"><div className="label">Redirecționați</div><div className="big">{st?.redirected ?? '–'}</div></div>
            <div className="card"><div className="label">Pleacă în 30 min</div><div className="big">{st?.leaving_30 ?? '–'}</div></div>
            <div className="card"><div className="label">Comenzi</div><div className="big">{orders}</div></div>
          </div>

          <section className="card">
            <div className="head">
              <h2 className="label">Fără aplicație vs cu aplicația</h2>
              <button className={`btn ${cmpState.busy ? 'loading' : ''}`} onClick={runCompare} disabled={cmpState.busy}>{cmpState.busy ? 'Se calculează…' : cmp ? 'Recalculează' : 'Compară'}</button>
            </div>
            {cmp ? (
              <div style={{ height: 180 }}>
                <ResponsiveContainer>
                  <LineChart data={chart} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                    <XAxis dataKey="t" stroke="#9A98A8" tick={{ fontSize: 11 }} interval={11} tickLine={false} />
                    <YAxis stroke="#9A98A8" tick={{ fontSize: 11 }} width={28} tickLine={false} axisLine={false} unit="" />
                    <Tooltip contentStyle={{ background: '#15151E', border: '1px solid #2A2A3A', borderRadius: 14 }} formatter={(v) => `${v} min`} />
                    <Line dataKey="fara" name="fără aplicație" stroke="#9A98A8" strokeDasharray="4 4" dot={false} isAnimationActive={false} />
                    <Line dataKey="cu" name={`cu aplicația (${Math.round(cmp.adoption * 100)}%)`} stroke="#D4FF3A" strokeWidth={3} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="hint">Rulează aceeași noapte de două ori, o dată fără aplicație și o dată cu ea, și arată coada medie în minute.</p>}
            {cmp && <p className="hint">Linia punctată: fără aplicație. Linia verde: cu aplicația.</p>}
            {cmpState.err && <p className="error">{cmpState.err}</p>}
          </section>

          <section className="card">
            <div className="label">Simulator</div>
            <div className="controls">
          <div className="seg" role="group" aria-label="Simulator">
            <button aria-pressed={!!st?.running} onClick={() => control({ running: true })}>Pornit</button>
            <button aria-pressed={!st?.running} onClick={() => control({ running: false })}>Oprit</button>
          </div>
          <div className="seg" role="group" aria-label="Mod">
            <button aria-pressed={st?.mode === 'no_app'} onClick={() => control({ mode: 'no_app' })}>Fără aplicație</button>
            <button aria-pressed={st?.mode === 'app'} onClick={() => control({ mode: 'app' })}>Cu aplicația</button>
          </div>
          <label className="adopt">
            Folosesc aplicația <b>{Math.round((adopt ?? st?.adoption ?? 0) * 100)}%</b>
            <input type="range" min={0} max={1} step={0.1} value={adopt ?? st?.adoption ?? 0} disabled={st?.mode !== 'app'}
              onChange={e => setAdopt(+e.target.value)} onPointerUp={commitAdopt} onKeyUp={commitAdopt} onBlur={commitAdopt} />
          </label>
          <div className="seg" role="group" aria-label="Viteză">
            <button aria-pressed={st?.speed !== 300} onClick={() => control({ speed: 60 })}>x60</button>
            <button aria-pressed={st?.speed === 300} onClick={() => control({ speed: 300 })}>x300</button>
          </div>
          <button className="btn" onClick={() => confirm('Pornește noaptea din nou de la 20:00?') && control({ reset_requested: true })}>De la capăt</button>
            </div>
            {ctlErr && <p className="error">{ctlErr}</p>}
          </section>

          <section className="card">
            <div className="head"><h2 className="label">Ce se întâmplă dacă</h2></div>
            <div className="chips">
              {SCENARIOS.map(s => (
                <button key={s.id} className={`btn ${what?.scenario === s.id ? 'hot' : ''} ${busy === s.id ? 'loading' : ''}`} onClick={() => runWhatIf(s.id)} disabled={busy !== null && busy !== s.id}>
                  {busy === s.id ? 'Se simulează…' : s.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
              <span className="label">Barul pentru „Bar închis”</span>
              <select className="field" value={barId} onChange={e => setBarId(e.target.value)} aria-label="Barul care se închide">
                {bars.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            {what && (
              <div className="result">
                <div className="head" style={{ marginBottom: 8 }}>
                  <span className="label">{label(what.scenario)}{what.scenario === 'bar_closed' ? `: ${placeName(barId)}` : ''}, peste 30 de minute</span>
                  <button className="btn icon" onClick={() => setWhat(null)} aria-label="Închide rezultatul">×</button>
                </div>
                {what.err && <p className="error">{what.err}</p>}
                {!what.fwd && !what.err && <p className="hint">Simulatorul rulează 30 de minute înainte…</p>}
                {what.fwd && (
                  <>
                    <div className="compare">
                      <div><div className="label">Coada medie acum</div><div className="big">{Math.round(what.fwd.before.avg_wait_min)}<small>min</small></div></div>
                      <div><div className="label">Peste 30 min</div><div className="big" style={{ color: what.fwd.after.avg_wait_min > what.fwd.before.avg_wait_min ? 'var(--hot)' : 'var(--ok)' }}>{Math.round(what.fwd.after.avg_wait_min)}<small>min</small></div></div>
                    </div>
                    <p className="hint">Cel mai rău: {placeName(what.fwd.after.worst_place_id)}, {Math.round(what.fwd.after.max_wait_min)} min.</p>
                    {what.plan && (
                      <div style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 4px' }}>{what.plan.summary}</p>
                        {what.plan.actions.map((a, i) => <div key={i} className="action"><b>{a.title}</b><span>{a.detail}</span></div>)}
                      </div>
                    )}
                    {!what.plan && !what.planErr && <p className="hint">Se scrie planul de acțiuni…</p>}
                    {what.planErr && <p className="error">{what.planErr}</p>}
                  </>
                )}
              </div>
            )}
          </section>
          <OpsPanel places={places} setPlaces={setPlaces} />
        </aside>
      </main>
    </div>
  )
}
