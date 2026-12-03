import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, AlertTriangle, HeartPulse, Plus, Siren, Sparkles, Trash2 } from 'lucide-react'
import { db } from '@/lib/db'
import { useCollection } from '@/lib/hooks'
import { correlateSymptomsWithMeds, evaluateVitalsAlert } from '@/lib/clinicalRules'
import { ymd } from '@/lib/schedule'
import { Empty, Field, PageHeader, SEVERITY, Skeleton, VoiceButton } from '@/components/ui'

const LEVELS = ['leve', 'moderado', 'grave']
const QUICK = ['Dor de cabeça', 'Náusea', 'Tontura', 'Cansaço', 'Insônia', 'Dor no estômago', 'Falta de ar', 'Coceira']
const EMPTY_SYMPTOM = { description: '', severity: 'leve', intensity: 3, medication_id: '', tags: [] }
const EMPTY_VITAL = { systolic: '', diastolic: '', bpm: '', glucose: '', glucose_ctx: 'jejum', spo2: '', weight: '', notes: '' }

export default function Symptoms() {
  const { items, loading } = useCollection('symptoms')
  const { items: meds } = useCollection('medications')
  const [tab, setTab] = useState('symptoms')
  const [form, setForm] = useState(EMPTY_SYMPTOM)
  const [vitalForm, setVitalForm] = useState(EMPTY_VITAL)
  const [filter, setFilter] = useState('all')
  const set = (p) => setForm((f) => ({ ...f, ...p }))
  const setV = (p) => setVitalForm((f) => ({ ...f, ...p }))

  const onlySymptoms = useMemo(() => items.filter((s) => !s.kind || s.kind === 'symptom'), [items])
  const onlyVitals = useMemo(() => items.filter((s) => s.kind === 'vital').sort((a, b) => b.created_at.localeCompare(a.created_at)), [items])
  const correlations = useMemo(() => correlateSymptomsWithMeds(onlySymptoms, meds), [onlySymptoms, meds])

  const saveSymptom = async () => {
    if (!form.description.trim() && !form.tags.length) return toast.error('Descreva o que está sentindo')
    const med = meds.find((m) => m.id === form.medication_id)
    await db.create('symptoms', {
      ...form,
      kind: 'symptom',
      description: form.description.trim() || form.tags.join(', '),
      intensity: Number(form.intensity),
      severity: form.intensity >= 7 ? 'grave' : form.intensity >= 4 ? 'moderado' : 'leve',
      medication_name: med?.name || '',
    })
    toast.success('Sintoma salvo')
    if (Number(form.intensity) >= 8) toast.warning('Sintoma intenso. Se piorar ou houver falta de ar, ligue 192.', { duration: 10000 })
    setForm(EMPTY_SYMPTOM)
  }

  const saveVital = async () => {
    const hasAny = vitalForm.systolic || vitalForm.diastolic || vitalForm.glucose || vitalForm.spo2 || vitalForm.bpm || vitalForm.weight
    if (!hasAny) return toast.error('Preencha pelo menos uma medição')
    const alert = evaluateVitalsAlert(vitalForm)
    const parts = [
      vitalForm.systolic && vitalForm.diastolic ? `PA ${vitalForm.systolic}×${vitalForm.diastolic} mmHg` : '',
      vitalForm.bpm ? `FC ${vitalForm.bpm} bpm` : '',
      vitalForm.glucose ? `Glicemia ${vitalForm.glucose} mg/dL (${vitalForm.glucose_ctx})` : '',
      vitalForm.spo2 ? `SpO2 ${vitalForm.spo2}%` : '',
      vitalForm.weight ? `Peso ${vitalForm.weight} kg` : '',
    ].filter(Boolean)

    await db.create('symptoms', {
      kind: 'vital',
      ...vitalForm,
      systolic: vitalForm.systolic ? Number(vitalForm.systolic) : null,
      diastolic: vitalForm.diastolic ? Number(vitalForm.diastolic) : null,
      bpm: vitalForm.bpm ? Number(vitalForm.bpm) : null,
      glucose: vitalForm.glucose ? Number(vitalForm.glucose) : null,
      spo2: vitalForm.spo2 ? Number(vitalForm.spo2) : null,
      weight: vitalForm.weight ? Number(vitalForm.weight) : null,
      description: parts.join(' · '),
      severity: alert.level === 'critical' ? 'grave' : alert.level === 'warn' ? 'moderado' : 'leve',
    })
    toast.success('Sinais vitais registrados')
    if (alert.level === 'critical') toast.error(alert.message, { duration: 12000 })
    else if (alert.level === 'warn') toast.warning(alert.message, { duration: 8000 })
    setVitalForm(EMPTY_VITAL)
  }

  const sorted = useMemo(() => [...onlySymptoms].sort((a, b) => b.created_at.localeCompare(a.created_at)), [onlySymptoms])
  const shown = sorted.filter((s) => filter === 'all' || s.severity === filter)

  const chart = useMemo(() => {
    const byDay = new Map()
    for (const s of onlySymptoms) {
      const d = s.created_at.slice(0, 10)
      byDay.set(d, Math.max(byDay.get(d) ?? 0, Number(s.intensity) || ({ leve: 2, moderado: 5, grave: 8 }[s.severity] ?? 0)))
    }
    const out = []
    for (let i = 29; i >= 0; i--) {
      const day = new Date(); day.setDate(day.getDate() - i)
      const k = ymd(day)
      out.push({ label: day.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), v: byDay.get(k) ?? null })
    }
    return out
  }, [onlySymptoms])
  const hasChart = chart.some((c) => c.v != null)

  const vitalsChart = useMemo(() => {
    return [...onlyVitals].reverse().slice(-20).map((v) => ({
      label: new Date(v.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      sys: v.systolic || null,
      dia: v.diastolic || null,
      glu: v.glucose || null,
    }))
  }, [onlyVitals])

  const latestVitalAlert = onlyVitals[0] ? evaluateVitalsAlert(onlyVitals[0]) : { level: 'ok', message: '' }

  return (
    <div className="fade-up">
      <PageHeader eyebrow="Diário clínico" title="Sintomas e Sinais Vitais" subtitle="Acompanhe como se sente, pressão arterial, glicemia e possíveis reações a remédios." />

      <div className="flex gap-1 p-1 mb-6 rounded-full bg-surface border border-line w-fit">
        <button onClick={() => setTab('symptoms')} className={`px-5 h-10 rounded-full text-sm font-medium flex items-center gap-2 ${tab === 'symptoms' ? 'bg-brand text-on-brand' : 'text-sub hover:bg-muted'}`}>
          <Activity className="w-4 h-4" /> Sintomas ({onlySymptoms.length})
        </button>
        <button onClick={() => setTab('vitals')} className={`px-5 h-10 rounded-full text-sm font-medium flex items-center gap-2 ${tab === 'vitals' ? 'bg-brand text-on-brand' : 'text-sub hover:bg-muted'}`}>
          <HeartPulse className="w-4 h-4" /> Sinais Vitais ({onlyVitals.length})
        </button>
      </div>

      {tab === 'symptoms' ? (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-5">
          <section className="card p-5 sm:p-6 h-fit">
            <h2 className="font-display text-xl font-medium text-brand mb-4">Novo registro de sintoma</h2>
            <div className="grid gap-4">
              <div className="flex flex-wrap gap-2">
                {QUICK.map((t) => {
                  const on = form.tags.includes(t)
                  return <button key={t} type="button" onClick={() => set({ tags: on ? form.tags.filter((x) => x !== t) : [...form.tags, t] })}
                    className={`min-h-[40px] px-3.5 py-2 rounded-full text-sm border transition-colors ${on ? 'bg-brand text-on-brand border-brand' : 'border-line text-sub hover:bg-muted'}`}>{t}</button>
                })}
              </div>
              <Field label="Descrição" aside={<VoiceButton value={form.description} onChange={(v) => set({ description: v })} />}>
                <textarea className="field" rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="Ex.: dor de cabeça uma hora depois do remédio da manhã" />
              </Field>
              <Field label={`Intensidade: ${form.intensity}/10`}>
                <input type="range" min="0" max="10" value={form.intensity} onChange={(e) => set({ intensity: Number(e.target.value) })} className="w-full accent-[rgb(var(--brand))]" aria-label="Intensidade" />
                <div className="flex justify-between text-[10px] text-faint uppercase tracking-widest"><span>leve</span><span>moderado</span><span>grave</span></div>
              </Field>
              <Field label="Medicamento relacionado">
                <select className="field" value={form.medication_id} onChange={(e) => set({ medication_id: e.target.value })}>
                  <option value="">Nenhum</option>
                  {meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </Field>
              <button onClick={saveSymptom} className="btn-primary"><Plus className="w-4 h-4" />Registrar sintoma</button>
            </div>
          </section>

          <div className="space-y-5 min-w-0">
            {correlations.length > 0 && (
              <section className="card p-5 border-warn/40 bg-warn/[0.04]">
                <div className="flex items-center gap-2 text-warn font-medium text-sm mb-2">
                  <Sparkles className="w-4 h-4" /> Radar Sintoma × Medicamento (levar ao médico)
                </div>
                <ul className="space-y-1.5 text-xs text-sub">
                  {correlations.slice(0, 4).map((c) => (
                    <li key={c.symptomId}>• <b>{c.symptom}</b> ↔ <b>{c.medName}</b>: {c.reason}.</li>
                  ))}
                </ul>
              </section>
            )}

            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-xl font-medium text-brand">Últimos 30 dias</h2>
              <p className="text-xs text-faint mt-0.5 mb-4">Maior intensidade registrada por dia</p>
              {hasChart ? (
                <div className="h-44 -ml-4" role="img" aria-label="Gráfico de intensidade dos sintomas nos últimos 30 dias">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="rgb(var(--line))" vertical={false} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} interval={6} tick={{ fill: 'rgb(var(--faint))', fontSize: 11 }} />
                      <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tickLine={false} axisLine={false} width={28} tick={{ fill: 'rgb(var(--faint))', fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 12, fontSize: 12 }} formatter={(v) => [`${v}/10`, 'Intensidade']} />
                      <Line type="monotone" dataKey="v" stroke="rgb(var(--accent))" strokeWidth={2} dot={{ r: 3, fill: 'rgb(var(--accent))' }} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="text-sm text-faint">O gráfico aparece depois do primeiro registro.</p>}
            </section>

            <section className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="font-display text-xl font-medium text-brand">Histórico</h2>
                <div className="flex gap-1">
                  {['all', ...LEVELS].map((v) => (
                    <button key={v} onClick={() => setFilter(v)} className={`px-3 h-8 rounded-full text-xs ${filter === v ? 'bg-brand text-on-brand' : 'text-sub hover:bg-muted'}`}>{v === 'all' ? 'Todos' : SEVERITY[v].label}</button>
                  ))}
                </div>
              </div>
              {loading ? <Skeleton rows={3} /> : shown.length === 0 ? (
                <Empty icon={<Activity className="w-6 h-6" />} title="Sem registros" />
              ) : (
                <ul className="space-y-3">
                  {shown.map((s) => (
                    <li key={s.id} className="p-4 rounded-2xl border border-line">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`chip ${SEVERITY[s.severity]?.cls}`}>{SEVERITY[s.severity]?.label}</span>
                          {s.intensity != null && <span className="text-xs text-faint tabular-nums">{s.intensity}/10</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-faint">{new Date(s.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                          <button onClick={() => window.confirm('Excluir este registro?') && db.remove('symptoms', s.id)} className="p-1.5 rounded-full text-faint hover:text-danger hover:bg-muted" aria-label="Excluir"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm">{s.description}</p>
                      {s.medication_name && <p className="mt-1 text-xs text-faint">Relacionado a: {s.medication_name}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-5">
          <section className="card p-5 sm:p-6 h-fit space-y-4">
            <h2 className="font-display text-xl font-medium text-brand">Registrar Sinais Vitais</h2>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Pressão máx (Sist.)" hint="mmHg">
                <input type="number" className="field" value={vitalForm.systolic} onChange={(e) => setV({ systolic: e.target.value })} placeholder="120" />
              </Field>
              <Field label="Pressão mín (Diast.)" hint="mmHg">
                <input type="number" className="field" value={vitalForm.diastolic} onChange={(e) => setV({ diastolic: e.target.value })} placeholder="80" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Glicemia" hint="mg/dL">
                <input type="number" className="field" value={vitalForm.glucose} onChange={(e) => setV({ glucose: e.target.value })} placeholder="98" />
              </Field>
              <Field label="Momento da glicemia">
                <select className="field" value={vitalForm.glucose_ctx} onChange={(e) => setV({ glucose_ctx: e.target.value })}>
                  <option value="jejum">Em jejum</option>
                  <option value="pós-refeição">2h após refeição</option>
                  <option value="ao dormir">Antes de dormir</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Pulso (bpm)">
                <input type="number" className="field" value={vitalForm.bpm} onChange={(e) => setV({ bpm: e.target.value })} placeholder="72" />
              </Field>
              <Field label="SpO2 (%)">
                <input type="number" className="field" value={vitalForm.spo2} onChange={(e) => setV({ spo2: e.target.value })} placeholder="98" />
              </Field>
              <Field label="Peso (kg)">
                <input type="number" step="0.1" className="field" value={vitalForm.weight} onChange={(e) => setV({ weight: e.target.value })} placeholder="70.5" />
              </Field>
            </div>
            <Field label="Observações">
              <input className="field" value={vitalForm.notes} onChange={(e) => setV({ notes: e.target.value })} placeholder="Medido sentado após 5 min de repouso" />
            </Field>
            <button onClick={saveVital} className="btn-primary w-full"><Plus className="w-4 h-4" />Salvar medição</button>
          </section>

          <div className="space-y-5 min-w-0">
            {latestVitalAlert.level !== 'ok' && (
              <div className={`card p-4 border flex items-start justify-between gap-3 ${latestVitalAlert.level === 'critical' ? 'border-danger/40 bg-danger/10 text-danger' : 'border-warn/40 bg-warn/10 text-warn'}`}>
                <div className="flex items-start gap-2.5 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{latestVitalAlert.message}</span>
                </div>
                {latestVitalAlert.level === 'critical' && (
                  <a href="tel:192" className="btn btn-sm bg-danger text-white shrink-0"><Siren className="w-3.5 h-3.5" /> 192</a>
                )}
              </div>
            )}

            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-xl font-medium text-brand">Tendência de Pressão e Glicemia</h2>
              <p className="text-xs text-faint mt-0.5 mb-4">Últimas medições registradas</p>
              {vitalsChart.length > 0 ? (
                <div className="h-48 -ml-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={vitalsChart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="rgb(var(--line))" vertical={false} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--faint))', fontSize: 11 }} />
                      <YAxis tickLine={false} axisLine={false} width={34} tick={{ fill: 'rgb(var(--faint))', fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 12, fontSize: 12 }} />
                      <Line type="monotone" dataKey="sys" name="PA Sistólica" stroke="#C83232" strokeWidth={2} connectNulls />
                      <Line type="monotone" dataKey="dia" name="PA Diastólica" stroke="#C85A32" strokeWidth={2} connectNulls />
                      <Line type="monotone" dataKey="glu" name="Glicemia" stroke="#1A4331" strokeWidth={2} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="text-sm text-faint">O gráfico aparece após a primeira medição.</p>}
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-xl font-medium text-brand mb-4">Histórico de Sinais Vitais</h2>
              {onlyVitals.length === 0 ? (
                <Empty icon={<HeartPulse className="w-6 h-6" />} title="Nenhuma medição ainda" text="Registre pressão, glicemia ou oxigenação para acompanhar no relatório." />
              ) : (
                <ul className="space-y-3">
                  {onlyVitals.map((v) => (
                    <li key={v.id} className="p-4 rounded-2xl border border-line">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sm">{v.description}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs text-faint">{new Date(v.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                          <button onClick={() => window.confirm('Excluir esta medição?') && db.remove('symptoms', v.id)} className="p-1.5 rounded-full text-faint hover:text-danger hover:bg-muted" aria-label="Excluir"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      {v.notes && <p className="mt-1 text-xs text-sub">{v.notes}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
