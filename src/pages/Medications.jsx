import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Pill, Plus, Trash2, Edit3, Sparkles, Search, CalendarPlus, PackagePlus, Pause, Play,
  Printer, BookOpen, AlertTriangle, BadgeCheck, MessageCircle,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { db, getProfile } from '@/lib/db'
import { useCollection } from '@/lib/hooks'
import { findMedicationInfo } from '@/lib/brazilianMedDictionary'
import { detectScheduleConflicts } from '@/lib/clinicalRules'
import { getMedPhoto, onMedPhotosChange } from '@/lib/medPhotos'
import { whatsappHref } from '@/lib/phone'
import { listPrescriptions, onPrescriptionsChange } from '@/lib/prescriptions'
import { medTimes, stockDays } from '@/lib/schedule'
import { buildICS, download } from '@/lib/reminders'
import MedicationForm from '@/components/MedicationForm'
import MedicationGuideModal from '@/components/MedicationGuideModal'
import PrescriptionModal from '@/components/PrescriptionModal'
import { Empty, IconTile, Modal, PageHeader, Skeleton, Field } from '@/components/ui'

const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export default function Medications() {
  const { user } = useAuth()
  const { items, loading } = useCollection('medications')
  const [params, setParams] = useSearchParams()
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(null)
  const [open, setOpen] = useState(false)
  const [rxOpen, setRxOpen] = useState(false)
  const [guideMed, setGuideMed] = useState(null)
  const [savedCount, setSavedCount] = useState(() => listPrescriptions(user?.id).length)
  const [, setPhotoTick] = useState(0)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('active')
  const [restock, setRestock] = useState(null)
  const [restockQty, setRestockQty] = useState('')

  useEffect(() => { getProfile().then(setProfile).catch(() => {}) }, [])

  useEffect(() => {
    setSavedCount(listPrescriptions(user?.id).length)
    return onPrescriptionsChange(() => setSavedCount(listPrescriptions(user?.id).length))
  }, [user?.id])

  useEffect(() => onMedPhotosChange(() => setPhotoTick((n) => n + 1)), [])

  useEffect(() => {
    if (params.get('novo')) { setEditing(null); setOpen(true); setParams({}, { replace: true }) }
    else if (params.get('receituario')) { setRxOpen(true); setParams({}, { replace: true }) }
  }, [params, setParams])

  const conflicts = useMemo(() => detectScheduleConflicts(items), [items])
  const lowStock = useMemo(
    () => items.filter((m) => m.active && stockDays(m) != null && stockDays(m) <= (Number(m.low_stock_days) || 7)),
    [items],
  )

  const list = useMemo(() => items
    .filter((m) => filter === 'all' || (filter === 'active' ? m.active : !m.active))
    .filter((m) => !q || `${m.name} ${m.notes} ${m.prescribed_by}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')), [items, q, filter])

  const remove = async (m) => {
    if (!window.confirm(`Excluir ${m.name}? O histórico de doses é mantido.`)) return
    await db.remove('medications', m.id)
    toast.success('Medicamento removido')
  }
  const toggle = (m) => db.update('medications', m.id, { ...m, active: !m.active }).then(() => toast.success(m.active ? 'Pausado' : 'Retomado'))
  const doRestock = async () => {
    const n = Number(restockQty)
    if (!(n > 0)) return toast.error('Informe a quantidade comprada')
    await db.update('medications', restock.id, { ...restock, stock_qty: (Number(restock.stock_qty) || 0) + n })
    toast.success('Estoque atualizado'); setRestock(null); setRestockQty('')
  }
  const exportCalendar = () => {
    const active = items.filter((m) => m.active && !m.as_needed)
    if (!active.length) return toast.error('Nenhum medicamento com horário para exportar')
    download('medtracker-doses.ics', buildICS(active), 'text/calendar')
    toast.success('Abra o arquivo para adicionar os alarmes à sua agenda')
  }

  const pharmacyLink = profile?.pharmacy?.phone && lowStock.length
    ? whatsappHref(
      profile.pharmacy.phone,
      `Olá${profile.pharmacy.name ? ` (${profile.pharmacy.name})` : ''}, gostaria de orçamento/reposição para ${user?.name || 'paciente'}:\n${lowStock.map((m) => `• ${m.name}${m.dosage ? ` — ${m.dosage}` : ''} (restam ${m.stock_qty ?? 0} un.)`).join('\n')}`,
    )
    : null

  return (
    <div className="fade-up">
      <PageHeader eyebrow="Farmácia pessoal" title="Medicamentos" subtitle="Doses, horários, fotos da caixa, conflitos e estoque."
        actions={<>
          <button onClick={() => setRxOpen(true)} className="btn-outline" title="Gerar print em PNG, PDF ou guardar foto do receituário">
            <Printer className="w-4 h-4" /> Print de receituário{savedCount > 0 ? ` (${savedCount})` : ''}
          </button>
          <button onClick={exportCalendar} className="btn-outline" title="Alarmes que tocam mesmo com o app fechado"><CalendarPlus className="w-4 h-4" />Alarmes na agenda</button>
          <Link to="/ia" className="btn-outline"><Sparkles className="w-4 h-4" />Ler receita</Link>
          <button onClick={() => { setEditing(null); setOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />Novo</button>
        </>} />

      {conflicts.length > 0 && (
        <section className="mb-5 space-y-2" aria-label="Alertas de horário">
          {conflicts.map((c) => (
            <div key={c.id} className={`rounded-2xl p-3.5 border flex items-start gap-3 text-xs ${c.severity === 'danger' ? 'bg-danger/10 border-danger/30 text-danger' : 'bg-warn/10 border-warn/30 text-warn'}`}>
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">{c.title}</div>
                <div className="mt-0.5 opacity-90">{c.text}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      {pharmacyLink && (
        <div className="mb-5 rounded-2xl border border-ok/30 bg-ok/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-ink"><b>{lowStock.length}</b> medicamento(s) com estoque baixo: {lowStock.map((m) => m.name).join(', ')}.</span>
          <a href={pharmacyLink} target="_blank" rel="noreferrer" className="btn-outline btn-sm bg-surface text-ok border-ok/30">
            <MessageCircle className="w-3.5 h-3.5" /> Pedir na farmácia ({profile.pharmacy.name || 'WhatsApp'})
          </a>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
          <input className="field pl-11" placeholder="Buscar medicamento…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
        </div>
        <div className="flex gap-1 p-1 rounded-full bg-surface border border-line self-start">
          {[['active', 'Em uso'], ['paused', 'Pausados'], ['all', 'Todos']].map(([v, l]) => (
            <button key={v} onClick={() => setFilter(v)} className={`px-4 h-9 rounded-full text-xs font-medium ${filter === v ? 'bg-brand text-on-brand' : 'text-sub hover:bg-muted'}`}>{l}</button>
          ))}
        </div>
      </div>

      {loading ? <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4"><Skeleton rows={3} className="h-48" /></div> : list.length === 0 ? (
        <div className="card p-6">
          <Empty icon={<Pill className="w-6 h-6" />} title={items.length ? 'Nada encontrado' : 'Nenhum medicamento ainda'}
            text={items.length ? 'Tente outra busca ou filtro.' : 'Adicione manualmente ou fotografe a receita para a IA preencher.'}
            action={items.length ? null : 'Adicionar'} onAction={() => setOpen(true)} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((m) => {
            const days = stockDays(m)
            const low = days != null && days <= (Number(m.low_stock_days) || 7)
            const times = medTimes(m)
            const photo = getMedPhoto(user?.id, m.id)
            const info = findMedicationInfo(m.name)
            const freqNote = m.alternate_days
              ? 'Dia sim, dia não'
              : m.days_of_week?.length
                ? m.days_of_week.map((d) => DAY_NAMES[d]).join(', ')
                : ''
            return (
              <article key={m.id} className="card p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  {photo ? (
                    <img src={photo} alt="" className="w-12 h-12 rounded-2xl object-cover border border-line shrink-0" />
                  ) : (
                    <IconTile><Pill className="w-4 h-4" /></IconTile>
                  )}
                  <div className="flex flex-wrap justify-end gap-1">
                    {info?.farmaciaPopular && (
                      <span className="chip border-ok/30 text-ok bg-ok/10" title="Disponível no Programa Farmácia Popular">
                        <BadgeCheck className="w-3 h-3" /> SUS Popular
                      </span>
                    )}
                    {low && <span className="chip border-danger/30 text-danger bg-danger/10">estoque baixo</span>}
                    <span className={`chip ${m.active ? 'border-ok/30 text-ok bg-ok/10' : 'border-line text-faint'}`}>{m.active ? 'em uso' : 'pausado'}</span>
                  </div>
                </div>
                <h3 className="mt-4 font-display text-lg font-medium">{m.name}</h3>
                <p className="text-xs text-faint mt-1">{[m.dosage, m.form].filter(Boolean).join(' · ') || 'sem dosagem'}</p>
                <dl className="mt-4 space-y-1.5 text-xs flex-1">
                  <div className="flex justify-between gap-3"><dt className="text-faint">Quando</dt><dd className="text-right tabular-nums">{m.as_needed ? 'se necessário' : times.length ? times.join(' · ') : '—'}</dd></div>
                  {freqNote && <div className="flex justify-between gap-3"><dt className="text-faint">Dias</dt><dd className="text-right">{freqNote}</dd></div>}
                  {m.with_food && <div className="flex justify-between"><dt className="text-faint">Alimento</dt><dd>tomar junto</dd></div>}
                  {(m.start_date || m.end_date) && <div className="flex justify-between"><dt className="text-faint">Período</dt><dd>{m.start_date ? new Date(m.start_date + 'T12:00').toLocaleDateString('pt-BR') : '…'} → {m.end_date ? new Date(m.end_date + 'T12:00').toLocaleDateString('pt-BR') : 'contínuo'}</dd></div>}
                  {m.stock_qty !== '' && m.stock_qty != null && <div className="flex justify-between"><dt className="text-faint">Estoque</dt><dd className={low ? 'text-danger font-medium' : ''}>{m.stock_qty} un.{days != null ? ` · ~${days} dia(s)` : ''}</dd></div>}
                  {m.prescribed_by && <div className="flex justify-between gap-3"><dt className="text-faint">Prescrito por</dt><dd className="truncate">{m.prescribed_by}</dd></div>}
                </dl>
                {m.notes && <p className="mt-3 text-xs text-sub border-t border-line pt-3 whitespace-pre-line">{m.notes}</p>}
                <div className="mt-5 flex flex-wrap gap-1.5">
                  <button onClick={() => setGuideMed(m)} className="btn-outline btn-sm" title="Para que serve e cuidados">
                    <BookOpen className="w-3.5 h-3.5" /> Bula
                  </button>
                  <button onClick={() => { setEditing(m); setOpen(true) }} className="btn-outline btn-sm flex-1"><Edit3 className="w-3.5 h-3.5" />Editar</button>
                  <button onClick={() => { setRestock(m); setRestockQty('') }} className="btn-outline btn-sm px-3" title="Registrar compra" aria-label={`Repor estoque de ${m.name}`}><PackagePlus className="w-3.5 h-3.5" /></button>
                  <button onClick={() => toggle(m)} className="btn-outline btn-sm px-3" title={m.active ? 'Pausar' : 'Retomar'} aria-label={m.active ? 'Pausar' : 'Retomar'}>{m.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}</button>
                  <button onClick={() => remove(m)} className="btn-danger btn-sm px-3" aria-label={`Excluir ${m.name}`}><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <MedicationForm open={open} onClose={() => setOpen(false)} initial={editing} />
      <PrescriptionModal open={rxOpen} onClose={() => setRxOpen(false)} />
      <MedicationGuideModal med={guideMed} onClose={() => setGuideMed(null)} />

      <Modal open={!!restock} onClose={() => setRestock(null)} title="Repor estoque" description={restock ? `${restock.name} · atual: ${restock.stock_qty || 0} un.` : ''}
        footer={<><button className="btn-ghost" onClick={() => setRestock(null)}>Cancelar</button><button className="btn-primary" onClick={doRestock}>Adicionar</button></>}>
        <Field label="Unidades compradas"><input type="number" min="1" className="field" value={restockQty} onChange={(e) => setRestockQty(e.target.value)} placeholder="30" autoFocus /></Field>
      </Modal>
    </div>
  )
}
