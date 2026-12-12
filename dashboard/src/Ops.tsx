// Panourile de operare (P1): SOS, mesaje pe zone, case deschise/închise, transport, raportări simulate.
import { useEffect, useState } from 'react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { API_URL, REPORT_KINDS, ZONES, clock, db, type Message, type Place, type ReportKind, type Sos, type Transport, type Zone } from './lib'
import { MOCK_PLACES, MOCK_SOS, MOCK_TRANSPORT } from './mock'

// rândurile unui tabel, live (actualizări pornite în contract), sau mock fără chei
export function useLive<T extends Record<string, any>>(table: string, mock: T[], key = 'id'): [T[], (f: (l: T[]) => T[]) => void] {
  const [rows, setRows] = useState<T[]>(db ? [] : mock)
  useEffect(() => {
    if (!db) return
    const c = db
    c.from(table).select('*').then(r => r.data && setRows(r.data as T[]))
    const ch = c.channel(`live-${table}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, p => {
        if (p.eventType === 'DELETE') setRows(l => l.filter(x => x[key] !== (p.old as T)[key]))
        else setRows(l => [...l.filter(x => x[key] !== (p.new as T)[key]), p.new as T])
      })
      .subscribe()
    return () => { c.removeChannel(ch) }
  }, [table, key])
  return [rows, setRows]
}

export const usePlaces = () => useLive<Place>('places', MOCK_PLACES)

// ---------- SOS: roșu, deasupra alertelor ----------
export function SosList() {
  const [sos, setSos] = useLive<Sos>('sos', MOCK_SOS)
  const open = sos.filter(s => s.status === 'open').sort((a, b) => b.created_at.localeCompare(a.created_at))
  const done = async (s: Sos) => {
    setSos(l => l.map(x => (x.id === s.id ? { ...x, status: 'closed' } : x)))
    if (db) await db.from('sos').update({ status: 'closed' }).eq('id', s.id)
  }
  const label = { medical: 'Medical', lost: 'Pierdut', other: 'Altceva' } as const
  if (!open.length) return null
  return (
    <div className="card" style={{ borderColor: 'var(--hot)' }}>
      <div className="label" style={{ color: 'var(--hot)' }}>SOS · {open.length}</div>
      {open.map(s => (
        <div key={s.id} className="alert" style={{ marginTop: 8, background: 'var(--hot)', color: 'var(--text)' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>{label[s.kind]} · {clock(s.created_at)}</b>
            <button className="pill" onClick={() => done(s)}>Rezolvat</button>
          </div>
          {s.lat != null && <div>{s.lat.toFixed(5)}, {s.lng?.toFixed(5)}</div>}
        </div>
      ))}
    </div>
  )
}

// ---------- mesaj pe zonă (scrie în messages) ----------
export function MessageForm() {
  const [zone, setZone] = useState<Zone | null>(null)
  const [kind, setKind] = useState<Message['kind']>('info')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [sent, setSent] = useState('')
  const send = async () => {
    if (!title.trim()) return
    const row = { zone, title: title.trim(), body: body.trim() || null, kind }
    if (db) { const r = await db.from('messages').insert(row); if (r.error) { setSent(r.error.message); return } }
    setSent(`Trimis: ${row.title}`); setTitle(''); setBody('')
  }
  return (
    <div className="card">
      <div className="label">Mesaj</div>
      <div className="row" style={{ marginTop: 8 }}>
        {ZONES.map(z => <button key={z.label} className={`pill ${zone === z.id ? 'active' : ''}`} onClick={() => setZone(z.id)}>{z.label}</button>)}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        {(['info', 'offer', 'warning'] as const).map(k => <button key={k} className={`pill ${kind === k ? 'active' : ''}`} onClick={() => setKind(k)}>{{ info: 'Info', offer: 'Ofertă', warning: 'Avertizare' }[k]}</button>)}
      </div>
      <input className="field" placeholder="Titlu" value={title} onChange={e => setTitle(e.target.value)} />
      <textarea className="field" placeholder="Text (opțional)" value={body} onChange={e => setBody(e.target.value)} rows={2} />
      <div className="row" style={{ marginTop: 8, justifyContent: 'space-between' }}>
        <span className="label">{sent}</span>
        <button className="pill primary" onClick={send}>Trimite</button>
      </div>
    </div>
  )
}

// ---------- deschis/închis și numărul de case (panoul scrie doar open și servers) ----------
export function PlacesControl({ places, setPlaces }: { places: Place[]; setPlaces: (f: (l: Place[]) => Place[]) => void }) {
  const list = places.filter(p => ['bar', 'food', 'wc', 'water', 'topup'].includes(p.type)).sort((a, b) => a.id.localeCompare(b.id, 'ro', { numeric: true }))
  const patch = async (p: Place, ch: Partial<Pick<Place, 'open' | 'servers'>>) => {
    setPlaces(l => l.map(x => (x.id === p.id ? { ...x, ...ch } : x)))
    if (db) await db.from('places').update(ch).eq('id', p.id)
  }
  return (
    <div className="card">
      <div className="label">Locuri și case</div>
      {list.map(p => (
        <div key={p.id} className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
          <span style={{ opacity: p.open ? 1 : 0.5 }}>{p.name}</span>
          <div className="row">
            <button className="pill small" onClick={() => patch(p, { servers: Math.max(1, p.servers - 1) })}>−</button>
            <span className="label" style={{ minWidth: 56, textAlign: 'center' }}>{p.servers} case</span>
            <button className="pill small" onClick={() => patch(p, { servers: p.servers + 1 })}>+</button>
            <button className={`pill small ${p.open ? 'active' : 'hot'}`} onClick={() => patch(p, { open: !p.open })}>{p.open ? 'Deschis' : 'Închis'}</button>
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------- transport: plecări față de locuri, pe sferturi de oră ----------
export function TransportPanel() {
  const [rows] = useLive<Transport>('transport', MOCK_TRANSPORT)
  const slots = new Map<string, { t: string; plecari: number; locuri: number }>()
  for (const r of [...rows].sort((a, b) => a.departs_at.localeCompare(b.departs_at))) {
    const d = new Date(r.departs_at)
    d.setMinutes(Math.floor(d.getMinutes() / 15) * 15, 0, 0)
    const k = d.toISOString()
    const s = slots.get(k) ?? { t: clock(k), plecari: 0, locuri: 0 }
    s.plecari += r.expected_load; s.locuri += r.capacity
    slots.set(k, s)
  }
  const data = [...slots.values()]
  return (
    <div className="card">
      <div className="label">Plecări față de locuri, pe sfert de oră</div>
      <div style={{ height: 180 }}>
        <ResponsiveContainer>
          <BarChart data={data}>
            <XAxis dataKey="t" stroke="#9A98A8" tick={{ fontSize: 11 }} interval={1} />
            <YAxis stroke="#9A98A8" tick={{ fontSize: 11 }} width={36} />
            <Tooltip contentStyle={{ background: '#15151E', border: '1px solid #2A2A3A' }} />
            <Bar dataKey="locuri" name="locuri" fill="#1F1F2B" />
            <Bar dataKey="plecari" name="vor să plece">
              {data.map((d, i) => <Cell key={i} fill={d.plecari > d.locuri ? '#FF4D4D' : '#D4FF3A'} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// ---------- raportări simulate: 40 de apeluri /api/report ----------
export function SimReports({ places }: { places: Place[] }) {
  const choices = places.filter(p => ['bar', 'food', 'wc', 'water', 'topup'].includes(p.type)).sort((a, b) => a.id.localeCompare(b.id, 'ro', { numeric: true }))
  const [placeId, setPlaceId] = useState('')
  const [kind, setKind] = useState<ReportKind>('out_of_stock')
  const [status, setStatus] = useState('')
  const pid = placeId || choices[0]?.id || ''
  const go = async () => {
    if (!pid) return
    if (!db) { setStatus('MOCK: 40 de raportări (fără API)'); return }
    setStatus('Trimit…')
    let ok = 0
    await Promise.all(Array.from({ length: 40 }, async () => {
      const r = await fetch(`${API_URL}/api/report`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: crypto.randomUUID(), place_id: pid, kind }),
      }).catch(() => null)
      if (r?.ok) ok++
    }))
    setStatus(`${ok}/40 raportări trimise`)
  }
  return (
    <div className="card">
      <div className="label">Raportări simulate</div>
      <div className="row" style={{ marginTop: 8 }}>
        <select className="field" value={pid} onChange={e => setPlaceId(e.target.value)}>
          {choices.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="field" value={kind} onChange={e => setKind(e.target.value as ReportKind)}>
          {REPORT_KINDS.map(k => <option key={k.id} value={k.id}>{k.label}</option>)}
        </select>
        <button className="pill" onClick={go}>Trimite 40</button>
      </div>
      {status && <div className="label" style={{ marginTop: 8 }}>{status}</div>}
    </div>
  )
}
