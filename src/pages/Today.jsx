import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Pill, Bell, Flame, PackageX, Check, SkipForward, Undo2, Clock, ArrowUpRight, Sparkles,
  CalendarDays, Activity, AlertTriangle, Plus, Printer, Stethoscope, Siren, PackagePlus, MessageCircle, Copy,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { db, getProfile } from '@/lib/db'
import { useCollection, useNow } from '@/lib/hooks'
import { slotsForDay, nextSlot, adherence, streak, stockDays, countdown } from '@/lib/schedule'
import { logSlot, undoSlot, logAsNeeded } from '@/lib/doses'
import { whatsappHref } from '@/lib/phone'
import { periodForTime } from '@/lib/prescriptionPrint'
import { buildMissedDoseAlertText, clearSnooze, formatLateDuration, getAlarmSettings, missedSlots } from '@/lib/reminders'
import { openSOS } from '@/components/SOSButton'
import PrescriptionModal from '@/components/PrescriptionModal'
import { Empty, Field, IconTile, Modal, Skeleton, Stat, SEVERITY } from '@/components/ui'

function greeting(d) {
  const h = d.getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

function SectionHeader({ title, subtitle, to, cta }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-5">
      <div>
        <h2 className="font-display text-xl font-medium text-brand">{title}</h2>
        {subtitle && <p className="text-xs text-faint mt-0.5">{subtitle}</p>}
      </div>
      {to && <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-strong shrink-0">{cta} <ArrowUpRight className="w-3.5 h-3.5" /></Link>}
    </div>
  )
}

export default function Today() {
  const { user } = useAuth()
  const now = useNow(1000)
  const meds = useCollection('medications')
  const doses = useCollection('doses')
  const appts = useCollection('appointments')
  const symptoms = useCollection('symptoms')
  const [rxOpen, setRxOpen] = useState(false)
  const [restock, setRestock] = useState(null)
  const [restockQty, setRestockQty] = useState('')
  const [emergencyContacts, setEmergencyContacts] = useState([])
  const loading = meds.loading || doses.loading

  useEffect(() => {
    getProfile().then((p) => setEmergencyContacts((p?.emergency_contacts || []).filter((c) => c.phone))).catch(() => {})
  }, [])

  const doRestock = async () => {
    const n = Number(restockQty)
    if (!(n > 0)) return toast.error('Informe a quantidade comprada')
    await db.update('medications', restock.id, { ...restock, stock_qty: (Number(restock.stock_qty) || 0) + n })
    toast.success('Estoque atualizado'); setRestock(null); setRestockQty('')
  }

  // Recompute heavy stats once a minute, not every second.
  const minute = Math.floor(now.getTime() / 60000)
  const today = useMemo(() => slotsForDay(meds.items, new Date(), doses.items), [meds.items, doses.items, minute]) // eslint-disable-line react-hooks/exhaustive-deps
  const stats = useMemo(() => adherence(meds.items, doses.items, 7), [meds.items, doses.items, minute]) // eslint-disable-line react-hooks/exhaustive-deps
  const seq = useMemo(() => streak(meds.items, doses.items), [meds.items, doses.items])
  const next = useMemo(() => nextSlot(meds.items, doses.items, new Date()), [meds.items, doses.items, minute]) // eslint-disable-line react-hooks/exhaustive-deps
  const missed = useMemo(
    () => missedSlots(meds.items, doses.items, new Date(), getAlarmSettings().missedGraceMin),
    [meds.items, doses.items, minute], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const lowStock = meds.items.filter((m) => m.active && stockDays(m) != null && stockDays(m) <= (Number(m.low_stock_days) || 7))
  const prn = meds.items.filter((m) => m.active && m.as_needed)
  const upcoming = appts.items.filter((a) => new Date(a.date_time) >= new Date(now.toDateString())).sort((a, b) => a.date_time.localeCompare(b.date_time)).slice(0, 3)
  const recentSymptoms = [...symptoms.items].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3)

  const done = today.filter((s) => s.log?.status === 'taken').length
  const act = async (slot, status) => {
    try {
      clearSnooze(slot.key)
      await logSlot(slot, status)
      toast.success(status === 'taken' ? `${slot.med.name} marcado como tomado` : `${slot.med.name} pulado`)
    } catch { toast.error('Não foi possível registrar') }
  }

  const missedAlertText = buildMissedDoseAlertText({
    patientName: user?.name,
    missedToday: missed.allMissedToday,
    missedYesterday: missed.missedYesterday,
  })
  const primaryContact = emergencyContacts[0]
  const missedWaHref = primaryContact ? whatsappHref(primaryContact.phone, missedAlertText) : null
  const copyMissedAlert = async () => {
    try {
      await navigator.clipboard.writeText(missedAlertText)
      toast.success('Aviso de doses não tomadas copiado')
    } catch {
      toast.error('Não foi possível copiar')
    }
  }

  const dateFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(now)

  return (
    <div className="fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <span className="label">{greeting(now)}, {user?.name?.split(' ')[0]}</span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brand mt-1 first-letter:uppercase">{dateFmt}</h1>
          <p className="text-faint text-sm mt-1">
            {today.length ? `${done} de ${today.length} doses tomadas hoje.` : 'Sua rotina de medicamentos aparece aqui.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button onClick={() => setRxOpen(true)} className="btn-outline btn-sm"><Printer className="w-3.5 h-3.5" />Print receituário</button>
          <Link to="/medicos" className="btn-outline btn-sm"><Stethoscope className="w-3.5 h-3.5" />Médicos</Link>
          <button onClick={openSOS} className="btn btn-sm bg-danger text-white hover:opacity-95"><Siren className="w-3.5 h-3.5" />SOS</button>
          <div className="card px-4 py-2 flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-brand" />
            <div className="font-display text-xl tabular-nums font-semibold text-brand">{now.toLocaleTimeString('pt-BR', { hour12: false })}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <Stat label="Próxima dose" tone="accent" icon={<Bell className="w-4 h-4" />}
          value={next ? <span className="flex items-center gap-2"><span className="pulse-dot inline-block w-2 h-2 rounded-full bg-accent" />{countdown(next.at, now)}</span> : '—'}
          hint={next ? `${next.med.name} · ${next.time}` : 'nenhuma agendada'} />
        <Stat label="Adesão 7 dias" icon={<Check className="w-4 h-4" />} tone={stats.pct == null ? 'brand' : stats.pct >= 80 ? 'ok' : stats.pct >= 50 ? 'accent' : 'danger'}
          value={stats.pct == null ? '—' : `${stats.pct}%`} hint={`${stats.taken} de ${stats.due} doses`} />
        <Stat label="Sequência" icon={<Flame className="w-4 h-4" />} value={seq} hint={seq === 1 ? 'dia completo' : 'dias completos'} />
        <Stat label="Estoque baixo" icon={<PackageX className="w-4 h-4" />} tone={lowStock.length ? 'danger' : 'brand'}
          value={loading ? '—' : lowStock.length} hint={lowStock.length ? lowStock.map((m) => m.name).join(', ') : 'tudo em dia'} />
      </div>

      {(missed.allMissedToday.length > 0 || missed.missedYesterday.length > 0) && (
        <section className="mt-6 card p-5 border-danger/40 bg-danger/[0.04]" aria-label="Doses não tomadas">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-danger text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-danger">
                  {missed.allMissedToday.length > 0
                    ? `${missed.allMissedToday.length} ${missed.allMissedToday.length === 1 ? 'dose não foi tomada no horário' : 'doses não foram tomadas no horário'}`
                    : `${missed.missedYesterday.length} ${missed.missedYesterday.length === 1 ? 'dose de ontem ficou sem registro' : 'doses de ontem ficaram sem registro'}`}
                </h2>
                <p className="text-xs text-sub mt-0.5">
                  Confirme se você já tomou ou avise seu familiar/cuidador.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {missedWaHref && (
                <a href={missedWaHref} target="_blank" rel="noreferrer" className="btn-outline btn-sm border-danger/30 text-danger bg-surface">
                  <MessageCircle className="w-3.5 h-3.5" /> Avisar {primaryContact.name || 'contato'}
                </a>
              )}
              <button type="button" onClick={copyMissedAlert} className="btn-outline btn-sm bg-surface">
                <Copy className="w-3.5 h-3.5" /> Copiar aviso
              </button>
            </div>
          </div>

          {missed.allMissedToday.length > 0 && (
            <ul className="mt-4 space-y-2">
              {missed.allMissedToday.map((s) => (
                <li key={s.key} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-surface border border-danger/25">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink">{s.med.name} <span className="text-faint font-normal">· {s.time}</span></div>
                    <div className="text-xs text-danger">Não tomada há {formatLateDuration(s.lateMinutes)}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => act(s, 'skipped')} className="btn-ghost btn-sm px-3">Pular</button>
                    <button onClick={() => act(s, 'taken')} className="btn-primary btn-sm"><Check className="w-3.5 h-3.5" /> Tomei</button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {missed.missedYesterday.length > 0 && (
            <div className="mt-3 pt-3 border-t border-danger/20">
              <div className="text-xs font-medium text-sub mb-2">Sem registro ontem ({missed.missedYesterday.length}):</div>
              <div className="flex flex-wrap gap-2">
                {missed.missedYesterday.map((s) => (
                  <div key={s.key} className="inline-flex items-center gap-2 rounded-full bg-surface border border-line px-3 py-1.5 text-xs">
                    <span><b>{s.med.name}</b> ({s.time})</span>
                    <button type="button" onClick={() => act(s, 'taken')} className="text-ok font-semibold hover:underline">Tomei</button>
                    <button type="button" onClick={() => act(s, 'skipped')} className="text-faint hover:underline">Não tomei</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-6">
        <section className="lg:col-span-2 card p-5 sm:p-6">
          <SectionHeader title="Doses de hoje" subtitle="Toque para registrar cada dose" to="/medicamentos" cta="Gerenciar" />
          {loading ? <Skeleton rows={4} /> : today.length === 0 && prn.length === 0 ? (
            <Empty icon={<Pill className="w-6 h-6" />} title="Nenhum medicamento agendado" text="Cadastre um remédio ou envie a foto da receita para a IA preencher." action="Adicionar medicamento" to="/medicamentos?novo=1" />
          ) : (
            <ol className="relative">
              {today.map((s) => {
                const late = !s.log && s.at < now && now - s.at > 30 * 60000
                const status = s.log?.status
                return (
                  <li key={s.key} className="flex items-center gap-3 sm:gap-4 py-3 border-b border-line last:border-0">
                    <div className={`w-14 text-center font-display tabular-nums font-semibold ${status === 'taken' ? 'text-ok' : late ? 'text-danger' : 'text-brand'}`}>{s.time}</div>
                    <IconTile tone={status === 'taken' ? 'ok' : late ? 'danger' : 'brand'}>{status === 'taken' ? <Check className="w-4 h-4" /> : <Pill className="w-4 h-4" />}</IconTile>
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium truncate ${status ? 'text-faint' : ''} ${status === 'skipped' ? 'line-through' : ''}`}>{s.med.name}</div>
                      <div className="text-xs text-faint truncate">
                        {periodForTime(s.time)} · {s.med.dosage || 'dose'}{s.med.with_food ? ' · com alimento' : ''}
                        {status === 'taken' && ` · tomado às ${new Date(s.log.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
                        {status === 'skipped' && ' · pulado'}
                        {late && ' · atrasado'}
                      </div>
                    </div>
                    {status ? (
                      <button onClick={() => undoSlot(s).catch(() => toast.error('Falha ao desfazer'))} className="btn-ghost btn-sm" aria-label={`Desfazer ${s.med.name}`}><Undo2 className="w-4 h-4" /><span className="hidden sm:inline">Desfazer</span></button>
                    ) : (
                      <div className="flex gap-1.5">
                        <button onClick={() => act(s, 'skipped')} className="btn-ghost btn-sm px-3" aria-label={`Pular ${s.med.name}`} title="Pular"><SkipForward className="w-4 h-4" /></button>
                        <button onClick={() => act(s, 'taken')} className="btn-primary btn-sm" aria-label={`Tomei ${s.med.name}`}><Check className="w-4 h-4" />Tomei</button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
          {prn.length > 0 && (
            <div className="mt-5 pt-5 border-t border-line">
              <div className="label mb-3">Se necessário</div>
              <div className="flex flex-wrap gap-2">
                {prn.map((m) => (
                  <button key={m.id} onClick={() => logAsNeeded(m).then(() => toast.success(`${m.name} registrado`))} className="btn-outline btn-sm"><Plus className="w-3.5 h-3.5" />{m.name}</button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <SectionHeader title="Adesão" subtitle="Doses tomadas nos últimos 7 dias" to="/relatorio" cta="Relatório" />
          {stats.due === 0 ? (
            <p className="text-sm text-faint">O gráfico aparece depois das primeiras doses registradas.</p>
          ) : (
            <div className="h-48 -ml-2" role="img" aria-label={`Adesão de ${stats.pct}% nos últimos 7 dias`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--faint))', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} hide />
                  <Tooltip cursor={{ fill: 'rgb(var(--muted))' }} contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 12, fontSize: 12 }}
                    formatter={(v, _n, p) => [v == null ? 'sem doses' : `${v}% (${p.payload.taken}/${p.payload.due})`, 'Adesão']} />
                  <Bar dataKey="pct" fill="rgb(var(--brand))" radius={[6, 6, 2, 2]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {lowStock.length > 0 && (
            <div className="mt-5 space-y-2">
              {lowStock.map((m) => (
                <div key={m.id} className="flex items-center gap-2 rounded-2xl bg-danger/10 text-danger p-3 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span className="flex-1"><b>{m.name}</b>: {stockDays(m) === 0 ? 'acabou' : `restam ~${stockDays(m)} dia(s)`}.</span>
                  <button type="button" onClick={() => { setRestock(m); setRestockQty('') }} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-danger/30 text-danger font-medium hover:bg-danger hover:text-white transition">
                    <PackagePlus className="w-3 h-3" /> Repor
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-6">
        <section className="card p-5 sm:p-6">
          <SectionHeader title="Próximas consultas" to="/agenda" cta="Agenda" />
          {upcoming.length === 0 ? (
            <Empty icon={<CalendarDays className="w-6 h-6" />} title="Nada agendado" action="Agendar consulta" to="/agenda?novo=1" />
          ) : (
            <ul className="space-y-3">
              {upcoming.map((a) => (
                <li key={a.id} className="p-4 rounded-2xl border border-line">
                  <div className="text-sm font-medium">{a.title || 'Consulta'}</div>
                  <div className="text-xs text-faint mt-0.5">{new Date(a.date_time).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}{a.doctor_name ? ` · ${a.doctor_name}` : ''}</div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <SectionHeader title="Diário" subtitle="Últimos sintomas" to="/diario" cta="Ver todos" />
          {recentSymptoms.length === 0 ? (
            <Empty icon={<Activity className="w-6 h-6" />} title="Sem registros" text="Anotar como você se sente ajuda o médico a ver padrões." action="Registrar" to="/diario" />
          ) : (
            <ul className="space-y-3">
              {recentSymptoms.map((s) => (
                <li key={s.id} className="p-4 rounded-2xl border border-line">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`chip ${SEVERITY[s.severity]?.cls}`}>{SEVERITY[s.severity]?.label || s.severity}</span>
                    <span className="text-xs text-faint">{new Date(s.created_at).toLocaleDateString('pt-BR')}</span>
                  </div>
                  <p className="mt-2 text-sm line-clamp-2">{s.description}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Link to="/ia" className="card card-hover p-6 relative overflow-hidden group">
          <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-muted" />
          <div className="relative">
            <IconTile tone="solid"><Sparkles className="w-5 h-5" /></IconTile>
            <div className="mt-6 label">IA Clínica</div>
            <h3 className="mt-2 font-display text-2xl font-semibold text-brand">Fotografe a receita</h3>
            <p className="mt-3 text-sm text-sub">A IA lê os remédios, monta os horários e cadastra tudo para você. Também resume exames e checa interações.</p>
            <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-brand group-hover:gap-3 transition-all">Abrir IA <ArrowUpRight className="w-4 h-4" /></div>
          </div>
        </Link>
      </div>

      <PrescriptionModal open={rxOpen} onClose={() => setRxOpen(false)} />
      <Modal open={!!restock} onClose={() => setRestock(null)} title="Repor estoque" description={restock ? `${restock.name} · atual: ${restock.stock_qty || 0} un.` : ''}
        footer={<><button className="btn-ghost" onClick={() => setRestock(null)}>Cancelar</button><button className="btn-primary" onClick={doRestock}>Adicionar</button></>}>
        <Field label="Unidades compradas"><input type="number" min="1" className="field" value={restockQty} onChange={(e) => setRestockQty(e.target.value)} placeholder="30" autoFocus /></Field>
      </Modal>
    </div>
  )
}
