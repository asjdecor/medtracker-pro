import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Pill, Bell, Flame, PackageX, Check, SkipForward, Undo2, Clock, ArrowUpRight, Sparkles,
  CalendarDays, Activity, AlertTriangle, Plus, Printer, Stethoscope, Siren, PackagePlus, MessageCircle, Copy,
  Eye, UserCheck, HardDriveDownload, FileWarning, HeartPulse, Camera,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { db, getProfile } from '@/lib/db'
import { useCollection, useLocalSetting, useNow } from '@/lib/hooks'
import { slotsForDay, nextSlot, adherence, streak, stockDays, countdown } from '@/lib/schedule'
import { getActiveCaregiver, setActiveCaregiver, logSlot, undoSlot, logAsNeeded } from '@/lib/doses'
import { getMedPhoto, onMedPhotosChange } from '@/lib/medPhotos'
import { expiringPrescriptions, fileToCompressedDataUrl, onPrescriptionsChange, savePrescription } from '@/lib/prescriptions'
import { whatsappHref } from '@/lib/phone'
import { periodForTime } from '@/lib/prescriptionPrint'
import { buildMissedDoseAlertText, clearSnooze, formatLateDuration, getAlarmSettings, missedSlots } from '@/lib/reminders'
import { openSOS } from '@/components/SOSButton'
import PrescriptionModal from '@/components/PrescriptionModal'
import CameraCaptureModal from '@/components/CameraCaptureModal'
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
  const navigate = useNavigate()
  const now = useNow(1000)
  const meds = useCollection('medications')
  const doses = useCollection('doses')
  const appts = useCollection('appointments')
  const symptoms = useCollection('symptoms')
  const [rxOpen, setRxOpen] = useState(false)
  const [camOpen, setCamOpen] = useState(false)
  const [restock, setRestock] = useState(null)
  const [restockQty, setRestockQty] = useState('')
  const [profile, setProfile] = useState(null)
  const [seniorMode, setSeniorMode] = useLocalSetting('mt.seniorMode', false)
  const [caregiver, setCaregiver] = useState(getActiveCaregiver)
  const [photoTick, setPhotoTick] = useState(0)
  const [rxTick, setRxTick] = useState(0)
  const [hideBackupHint, setHideBackupHint] = useState(false)
  const loading = meds.loading || doses.loading

  useEffect(() => {
    getProfile().then((p) => setProfile(p || {})).catch(() => {})
  }, [])
  useEffect(() => onMedPhotosChange(() => setPhotoTick((n) => n + 1)), [])
  useEffect(() => onPrescriptionsChange(() => setRxTick((n) => n + 1)), [])

  const emergencyContacts = useMemo(() => (profile?.emergency_contacts || []).filter((c) => c.phone), [profile])
  const pharmacy = profile?.pharmacy
  const caregivers = profile?.caregivers || []
  const changeCaregiver = (name) => { setCaregiver(name); setActiveCaregiver(name) }

  const handleRxCaptured = async (file) => {
    try {
      const image_data = await fileToCompressedDataUrl(file)
      savePrescription(user?.id, {
        title: `Receita · ${new Date().toLocaleDateString('pt-BR')}`,
        image_data,
      })
      toast.success('Foto da receita salva na galeria!')
    } catch {
      /* ignore compression error and still pass file to reader */
    }
    navigate('/ia', { state: { capturedFile: file } })
  }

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
  const expiringRx = useMemo(() => expiringPrescriptions(user?.id, 7), [user?.id, rxTick, minute]) // eslint-disable-line react-hooks/exhaustive-deps
  const needsBackup = useMemo(() => {
    if (hideBackupHint || meds.items.length === 0) return false
    try {
      const ts = Number(localStorage.getItem('mt.lastBackupAt') || 0)
      return !ts || (minute * 60000 - ts) > 14 * 86400000
    } catch { return false }
  }, [hideBackupHint, meds.items.length, minute])

  const done = today.filter((s) => s.log?.status === 'taken').length
  const act = async (slot, status) => {
    try {
      clearSnooze(slot.key)
      await logSlot(slot, status, caregiver)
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
  const pendingToday = today.find((s) => !s.log)
  const seniorTarget = pendingToday || next
  const seniorPhoto = seniorTarget ? getMedPhoto(user?.id, seniorTarget.med.id) : null
  void photoTick

  if (seniorMode) {
    return (
      <div className="fade-up max-w-xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="label">{greeting(now)}, {user?.name?.split(' ')[0]}</span>
            <h1 className="font-display text-2xl font-semibold text-brand mt-0.5 capitalize">{dateFmt}</h1>
          </div>
          <button onClick={() => setSeniorMode(false)} className="btn-outline btn-sm shrink-0">
            <Eye className="w-3.5 h-3.5" /> Modo completo
          </button>
        </div>

        <div className="card p-6 sm:p-8 text-center border-brand/25">
          <div className="text-sm font-medium text-faint uppercase tracking-widest">
            {pendingToday ? 'Sua próxima dose agora' : next ? `Próxima dose ${countdown(next.at, now)}` : 'Tudo em dia hoje'}
          </div>
          {seniorTarget ? (
            <>
              {seniorPhoto && (
                <img src={seniorPhoto} alt={seniorTarget.med.name} className="w-28 h-28 mx-auto mt-4 rounded-2xl object-cover border border-line" />
              )}
              <div className="font-display text-5xl font-bold text-brand tabular-nums mt-4">{seniorTarget.time}</div>
              <h2 className="font-display text-3xl font-semibold mt-2">{seniorTarget.med.name}</h2>
              <p className="text-base text-sub mt-1">
                {seniorTarget.med.dosage || '1 dose'}{seniorTarget.med.with_food ? ' · tomar com alimento' : ''}
              </p>
              {pendingToday && (
                <button
                  onClick={() => act(pendingToday, 'taken')}
                  className="btn-primary w-full h-16 text-xl font-bold mt-6 rounded-2xl"
                >
                  <Check className="w-6 h-6" /> JÁ TOMEI AGORA
                </button>
              )}
            </>
          ) : (
            <p className="text-lg text-sub mt-4">Você já concluiu os medicamentos de hoje ({done}/{today.length}).</p>
          )}
        </div>

        {missed.allMissedToday.length > 0 && (
          <div className="card p-5 border-danger/40 bg-danger/[0.04] space-y-3">
            <div className="text-base font-semibold text-danger">Doses atrasadas hoje ({missed.allMissedToday.length})</div>
            {missed.allMissedToday.map((s) => (
              <div key={s.key} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface border border-danger/25">
                <div>
                  <div className="font-semibold text-base">{s.med.name}</div>
                  <div className="text-xs text-danger">Horário das {s.time}</div>
                </div>
                <button onClick={() => act(s, 'taken')} className="btn-primary h-11 px-4 text-sm font-bold">
                  <Check className="w-4 h-4" /> JÁ TOMEI
                </button>
              </div>
            ))}
          </div>
        )}

        <button onClick={openSOS} className="btn w-full h-16 bg-danger text-white text-lg font-bold rounded-2xl hover:opacity-95">
          <Siren className="w-6 h-6" /> PEDIR AJUDA / SOS
        </button>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <Link to="/medicamentos" className="btn-outline justify-center"><Pill className="w-4 h-4" /> Ver remédios ({today.length})</Link>
          <Link to="/medicos" className="btn-outline justify-center"><Stethoscope className="w-4 h-4" /> Ligar p/ médico</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <span className="label">{greeting(now)}, {user?.name?.split(' ')[0]}</span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brand mt-1 first-letter:uppercase">{dateFmt}</h1>
          <p className="text-faint text-sm mt-1">
            {today.length ? `${done} de ${today.length} doses tomadas hoje.` : 'Sua rotina de medicamentos aparece aqui.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button onClick={() => setCamOpen(true)} className="btn-primary btn-sm"><Camera className="w-3.5 h-3.5" />Fotografar receita</button>
          <button onClick={() => setSeniorMode(true)} className="btn-outline btn-sm" title="Versão ampliada para idosos"><Eye className="w-3.5 h-3.5" />Tela simples</button>
          <button onClick={() => setRxOpen(true)} className="btn-outline btn-sm"><Printer className="w-3.5 h-3.5" />Print receituário</button>
          <Link to="/medicos" className="btn-outline btn-sm"><Stethoscope className="w-3.5 h-3.5" />Médicos</Link>
          <button onClick={openSOS} className="btn btn-sm bg-danger text-white hover:opacity-95"><Siren className="w-3.5 h-3.5" />SOS</button>
          <div className="card px-4 py-2 flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-brand" />
            <div className="font-display text-xl tabular-nums font-semibold text-brand">{now.toLocaleTimeString('pt-BR', { hour12: false })}</div>
          </div>
        </div>
      </div>

      {(caregivers.length > 0 || caregiver) && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-sub font-medium"><UserCheck className="w-3.5 h-3.5 text-brand" /> Quem está registrando:</span>
          <button type="button" onClick={() => changeCaregiver('')}
            className={`px-3 py-1 rounded-full border ${!caregiver ? 'bg-brand text-on-brand border-brand' : 'border-line text-sub hover:bg-muted'}`}>
            Paciente
          </button>
          {caregivers.map((c) => (
            <button key={c} type="button" onClick={() => changeCaregiver(c)}
              className={`px-3 py-1 rounded-full border ${caregiver === c ? 'bg-brand text-on-brand border-brand' : 'border-line text-sub hover:bg-muted'}`}>
              {c}
            </button>
          ))}
          {caregiver && !caregivers.includes(caregiver) && (
            <span className="chip bg-brand text-on-brand border-brand">{caregiver}</span>
          )}
        </div>
      )}

      {(expiringRx.length > 0 || needsBackup) && (
        <div className="mb-6 grid gap-2 sm:grid-cols-2">
          {expiringRx.length > 0 && (
            <div className="card p-3.5 border-warn/40 bg-warn/10 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileWarning className="w-4 h-4 text-warn shrink-0" />
                <span className="truncate">
                  <b>Receita {expiringRx[0].daysLeft < 0 ? 'vencida' : expiringRx[0].daysLeft === 0 ? 'vence hoje' : `vence em ${expiringRx[0].daysLeft}d`}</b>: {expiringRx[0].title}
                </span>
              </div>
              <button type="button" onClick={() => setRxOpen(true)} className="btn-outline btn-sm shrink-0 bg-surface">Ver</button>
            </div>
          )}
          {needsBackup && (
            <div className="card p-3.5 border-brand/25 bg-muted/60 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <HardDriveDownload className="w-4 h-4 text-brand shrink-0" />
                <span className="truncate">Faça um backup dos seus dados locais por segurança.</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Link to="/perfil#dados" className="btn-outline btn-sm bg-surface">Backup</Link>
                <button type="button" onClick={() => setHideBackupHint(true)} className="btn-ghost btn-sm px-2">Depois</button>
              </div>
            </div>
          )}
        </div>
      )}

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
                const photo = getMedPhoto(user?.id, s.med.id)
                return (
                  <li key={s.key} className="flex items-center gap-3 sm:gap-4 py-3 border-b border-line last:border-0">
                    <div className={`w-14 text-center font-display tabular-nums font-semibold ${status === 'taken' ? 'text-ok' : late ? 'text-danger' : 'text-brand'}`}>{s.time}</div>
                    {photo ? (
                      <img src={photo} alt="" className="w-10 h-10 rounded-xl object-cover border border-line shrink-0" />
                    ) : (
                      <IconTile tone={status === 'taken' ? 'ok' : late ? 'danger' : 'brand'}>{status === 'taken' ? <Check className="w-4 h-4" /> : <Pill className="w-4 h-4" />}</IconTile>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium truncate ${status ? 'text-faint' : ''} ${status === 'skipped' ? 'line-through' : ''}`}>{s.med.name}</div>
                      <div className="text-xs text-faint truncate">
                        {periodForTime(s.time)} · {s.med.dosage || 'dose'}{s.med.with_food ? ' · com alimento' : ''}
                        {status === 'taken' && ` · tomado às ${new Date(s.log.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
                        {status === 'taken' && s.log?.taken_by && ` · por ${s.log.taken_by}`}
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
              {lowStock.map((m) => {
                const pharmWa = pharmacy?.phone ? whatsappHref(pharmacy.phone, `Olá${pharmacy.name ? ` (${pharmacy.name})` : ''}! Gostaria de encomendar ${m.name}${m.dosage ? ` ${m.dosage}` : ''} — paciente ${user?.name || ''}.`) : null
                return (
                  <div key={m.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-danger/10 text-danger p-3 text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="flex-1 min-w-[120px]"><b>{m.name}</b>: {stockDays(m) === 0 ? 'acabou' : `restam ~${stockDays(m)} dia(s)`}.</span>
                    {pharmWa && (
                      <a href={pharmWa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-brand/30 text-brand font-medium hover:bg-brand hover:text-white transition">
                        <MessageCircle className="w-3 h-3" /> Pedir
                      </a>
                    )}
                    <button type="button" onClick={() => { setRestock(m); setRestockQty('') }} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-danger/30 text-danger font-medium hover:bg-danger hover:text-white transition">
                      <PackagePlus className="w-3 h-3" /> Repor
                    </button>
                  </div>
                )
              })}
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
              {upcoming.map((a) => {
                const daysUntil = Math.round((new Date(new Date(a.date_time).toDateString()) - new Date(now.toDateString())) / 86400000)
                return (
                  <li key={a.id} className="p-4 rounded-2xl border border-line">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-medium">{a.title || 'Consulta'}</div>
                      {daysUntil <= 1 && (
                        <span className="chip border-brand/30 text-brand bg-muted">{daysUntil === 0 ? 'Hoje' : 'Amanhã'}</span>
                      )}
                    </div>
                    <div className="text-xs text-faint mt-0.5">{new Date(a.date_time).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}{a.doctor_name ? ` · ${a.doctor_name}` : ''}</div>
                    {a.prep?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {a.prep.map((p) => <span key={p} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-sub">{p}</span>)}
                      </div>
                    )}
                  </li>
                )
              })}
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
                    <span className={`chip ${SEVERITY[s.severity]?.cls}`}>
                      {s.kind === 'vital' ? <HeartPulse className="w-3 h-3 mr-1 inline" /> : null}
                      {s.kind === 'vital' ? 'Sinal vital' : (SEVERITY[s.severity]?.label || s.severity)}
                    </span>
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
      <CameraCaptureModal
        open={camOpen}
        onClose={() => setCamOpen(false)}
        onCapture={handleRxCaptured}
        title="Fotografar receita médica"
        hint="Aponte para a receita, toque em Capturar foto e ela já será salva e preparada para leitura."
      />
      <Modal open={!!restock} onClose={() => setRestock(null)} title="Repor estoque" description={restock ? `${restock.name} · atual: ${restock.stock_qty || 0} un.` : ''}
        footer={<><button className="btn-ghost" onClick={() => setRestock(null)}>Cancelar</button><button className="btn-primary" onClick={doRestock}>Adicionar</button></>}>
        <Field label="Unidades compradas"><input type="number" min="1" className="field" value={restockQty} onChange={(e) => setRestockQty(e.target.value)} placeholder="30" autoFocus /></Field>
      </Modal>
    </div>
  )
}
