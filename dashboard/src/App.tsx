import { useEffect, useRef, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  API_URL, MAP_URL, SCENARIOS, clock, db, requestRun,
  type Alert, type CompareResult, type ForwardResult, type Plan, type Scenario, type SimState,
} from './lib'
import { MessageForm, PlacesControl, SimReports, SosList, TransportPanel, usePlaces } from './Ops'

const MOCK_STATE: SimState = {
  id: 1, running: true, mode: 'app', adoption: 0.7, speed: 60, scenario: 'none', reset_requested: false,
  sim_time: '2027-07-10T22:40:00+03:00', avg_wait_min: 8.8, redirected: 1240, leaving_30: 0,
}
const mockCurve = (k: number) => Array.from({ length: 49 }, (_, i) => ({
  t: new Date(Date.parse('2027-07-10T20:00:00+03:00') + i * 600_000).toISOString(),
  avg_wait: +Math.max(0, k * (Math.sin(i / 4) + 1.2) * (i / 48 + 0.2)).toFixed(1),
}))

export default function App() {
  const [st, setSt] = useState<SimState | null>(db ? null : MOCK_STATE)
  const [orders, setOrders] = useState(db ? 0 : 57)
  const [alerts, setAlerts] = useState<Alert[]>(db ? [] : [
    { id: 'm1', kind: 'long_queue', place_id: 'bar-1', title: 'Coadă lungă la Bar 1', detail: '18 min de așteptare', count: 1, status: 'open', created_at: '' },
  ])
  const [flash, setFlash] = useState<string | null>(null)
  const [cmp, setCmp] = useState<CompareResult | null>(null)
  const [busy, setBusy] = useState('')
  const [what, setWhat] = useState<{ scenario: Scenario; fwd: ForwardResult; plan: Plan | null } | null>(null)
  const [err, setErr] = useState('')
  const prevAvg = useRef<number | null>(null)
  const [better, setBetter] = useState(false)
  const [places, setPlaces] = usePlaces()
  const bars = places.filter(p => p.type === 'bar').sort((a, b) => a.id.localeCompare(b.id, 'ro', { numeric: true }))
  const [barId, setBarId] = useState('bar-2')

  // date live
  useEffect(() => {
    if (!db) return
    const c = db
    c.from('sim_state').select('*').eq('id', 1).single().then(r => r.data && setSt(r.data))
    c.from('alerts').select('*').neq('status', 'closed').order('created_at', { ascending: false }).then(r => r.data && setAlerts(r.data))
    const ch = c.channel('panou')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sim_state' }, p => setSt(p.new as SimState))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, p => {
        const a = p.new as Alert
        setAlerts(list => [a, ...list.filter(x => x.id !== a.id)].filter(x => x.status !== 'closed'))
        if (p.eventType === 'INSERT') { setFlash(a.id); setTimeout(() => setFlash(null), 900) }
      })
      .subscribe()
    const countOrders = () => c.from('orders').select('id', { count: 'exact', head: true }).then(r => setOrders(r.count ?? 0))
    countOrders()
    const iv = setInterval(countOrders, 5000)
    return () => { c.removeChannel(ch); clearInterval(iv) }
  }, [])

  useEffect(() => {
    if (!st) return
    if (prevAvg.current != null) setBetter(st.avg_wait_min < prevAvg.current)
    prevAvg.current = st.avg_wait_min
  }, [st?.avg_wait_min])

  // panoul scrie în sim_state doar coloanele lui
  const control = async (patch: Partial<Pick<SimState, 'running' | 'mode' | 'adoption' | 'speed' | 'scenario' | 'reset_requested'>>) => {
    setSt(s => (s ? { ...s, ...patch } : s))
    if (db) { const r = await db.from('sim_state').update(patch).eq('id', 1); if (r.error) setErr(r.error.message) }
  }

  const runCompare = async () => {
    setBusy('compare'); setErr('')
    try {
      setCmp(db
        ? await requestRun<CompareResult>({ kind: 'compare', scenario: 'none', minutes: 480, params: { adoption: st?.adoption ?? 0.7 } })
        : { no_app: mockCurve(14), app: mockCurve(4), adoption: 0.7 })
    } catch (e: any) { setErr(e.message) } finally { setBusy('') }
  }

  const runWhatIf = async (scenario: Scenario) => {
    setBusy(scenario); setErr(''); setWhat(null)
    try {
      const params = scenario === 'bar_closed' ? { place_id: barId } : {}
      const fwd = db
        ? await requestRun<ForwardResult>({ kind: 'forward', scenario, minutes: 30, params })
        : { before: { avg_wait_min: 8.8, max_wait_min: 15, worst_place_id: 'food-4', people_leaving_30: 0 }, after: { avg_wait_min: 21, max_wait_min: 43, worst_place_id: 'food-1', people_leaving_30: 0 }, per_place: [], transport: [] }
      setWhat({ scenario, fwd, plan: null })
      let plan: Plan
      if (db) {
        const r = await fetch(`${API_URL}/api/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenario, result: fwd }) })
        if (!r.ok) throw new Error(`/api/plan: ${r.status}`)
        plan = await r.json()
      } else plan = { summary: 'Plan demo (MOCK).', actions: [{ title: 'Deschide 2 case la Mâncare 3', detail: 'E acoperit și are coadă mică.', place_id: 'food-3' }] }
      setWhat({ scenario, fwd, plan })
    } catch (e: any) { setErr(e.message) } finally { setBusy('') }
  }

  const sendTeam = async (a: Alert) => {
    setAlerts(l => l.map(x => (x.id === a.id ? { ...x, status: 'team_sent' } : x)))
    if (db) await db.from('alerts').update({ status: 'team_sent' }).eq('id', a.id)
  }

  const chart = cmp ? cmp.no_app.map((p, i) => ({ t: clock(p.t), fara: p.avg_wait, cu: cmp.app[i]?.avg_wait })) : []

  return (
    <div className="grid">
      <div className="map"><iframe src={`${MAP_URL}?mode=admin`} title="Harta" /></div>
      <div className="side">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h1 className="title">Panou · {clock(st?.sim_time)}</h1>
          {!db && <span className="mock">Mock: fără chei Supabase</span>}
        </div>

        <div className="kpis">
          <div className="card"><div className="label">Coada medie</div><div className={`big ${better ? 'good' : ''}`}>{st ? Math.round(st.avg_wait_min) : '-'}<small style={{ fontSize: 24 }}> MIN</small></div></div>
          <div className="card"><div className="label">Redirecționați</div><div className="big">{st?.redirected ?? '-'}</div></div>
          <div className="card"><div className="label">Pleacă în 30 min</div><div className="big">{st?.leaving_30 ?? '-'}</div></div>
          <div className="card"><div className="label">Comenzi</div><div className="big">{orders}</div></div>
        </div>

        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="label">Fără aplicație vs cu aplicația</div>
            <button className="pill" onClick={runCompare} disabled={!!busy}>{busy === 'compare' ? 'Calculez…' : 'Compară'}</button>
          </div>
          <div style={{ height: 180 }}>
            {cmp && (
              <ResponsiveContainer>
                <LineChart data={chart}>
                  <XAxis dataKey="t" stroke="#9A98A8" tick={{ fontSize: 11 }} interval={5} />
                  <YAxis stroke="#9A98A8" tick={{ fontSize: 11 }} width={30} />
                  <Tooltip contentStyle={{ background: '#15151E', border: '1px solid #2A2A3A' }} />
                  <Line dataKey="fara" name="fără aplicație" stroke="#9A98A8" strokeDasharray="4 4" dot={false} />
                  <Line dataKey="cu" name="cu aplicația" stroke="#D4FF3A" strokeWidth={3} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card">
          <div className="label">Simulator</div>
          <div className="row" style={{ marginTop: 8 }}>
            <button className={`pill ${st?.running ? 'active' : ''}`} onClick={() => control({ running: !st?.running })}>{st?.running ? 'Pornit' : 'Oprit'}</button>
            <button className={`pill ${st?.mode === 'app' ? 'active' : ''}`} onClick={() => control({ mode: st?.mode === 'app' ? 'no_app' : 'app' })}>{st?.mode === 'app' ? 'Cu aplicația' : 'Fără aplicație'}</button>
            <button className={`pill ${st?.speed === 300 ? 'active' : ''}`} onClick={() => control({ speed: st?.speed === 300 ? 60 : 300 })}>x{st?.speed ?? 60}</button>
            <button className="pill" onClick={() => control({ reset_requested: true })}>De la capăt</button>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <span className="label">Folosesc aplicația: {Math.round((st?.adoption ?? 0) * 100)}%</span>
            <input type="range" min={0} max={1} step={0.1} value={st?.adoption ?? 0} onChange={e => control({ adoption: +e.target.value })} />
          </div>
        </div>

        <div className="card">
          <div className="label">Ce se întâmplă dacă</div>
          <div className="row" style={{ marginTop: 8 }}>
            {SCENARIOS.map(s => (
              <button key={s.id} className={`pill ${what?.scenario === s.id || busy === s.id ? 'hot' : ''}`} onClick={() => runWhatIf(s.id)} disabled={!!busy}>{s.label}</button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <span className="label">Barul închis:</span>
            <select className="field" value={barId} onChange={e => setBarId(e.target.value)}>
              {bars.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          {what && (
            <div style={{ marginTop: 12 }}>
              <div className="row" style={{ gap: 24 }}>
                <div><div className="label">Acum</div><div className="big" style={{ fontSize: 40 }}>{Math.round(what.fwd.before.avg_wait_min)} MIN</div></div>
                <div><div className="label">Peste 30 min</div><div className="big" style={{ fontSize: 40, color: 'var(--hot)' }}>{Math.round(what.fwd.after.avg_wait_min)} MIN</div></div>
              </div>
              {what.plan ? (
                <>
                  <p>{what.plan.summary}</p>
                  {what.plan.actions.map((a, i) => <div key={i} className="alert" style={{ marginTop: 8, borderLeftColor: 'var(--accent)' }}><b>{a.title}</b><br />{a.detail}</div>)}
                </>
              ) : <p className="label">Scriu planul…</p>}
            </div>
          )}
        </div>

        <SosList />

        <div className="card">
          <div className="label">Alerte</div>
          {alerts.length === 0 && <p className="label">Nicio alertă</p>}
          {alerts.map(a => (
            <div key={a.id} className={`alert ${flash === a.id ? 'flash' : ''}`} style={{ marginTop: 8 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <b>{a.title}{a.count > 1 ? ` · ${a.count} raportări` : ''}</b>
                {a.status === 'open' ? <button className="pill" onClick={() => sendTeam(a)}>Trimite echipă</button> : <span className="label">Echipă trimisă</span>}
              </div>
              <div style={{ color: 'var(--muted)' }}>{a.detail}</div>
            </div>
          ))}
        </div>
        <TransportPanel />
        <PlacesControl places={places} setPlaces={setPlaces} />
        <MessageForm />
        <SimReports places={places} />
        {err && <div className="alert">{err}</div>}
      </div>
    </div>
  )
}
