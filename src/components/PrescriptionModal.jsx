import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import {
  Camera, Download, FileImage, FileText, Loader2, Printer, Share2, Sparkles, Stethoscope, Trash2, Upload, ZoomIn, AlertTriangle, MessageCircle,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { getProfile } from '@/lib/db'
import { useCollection } from '@/lib/hooks'
import { formatPhone, whatsappHref } from '@/lib/phone'
import { medTimes } from '@/lib/schedule'
import { groupMedicationsByPeriod, renderPrescriptionPng } from '@/lib/prescriptionPrint'
import {
  fileToCompressedDataUrl, listPrescriptions, onPrescriptionsChange, removePrescription, savePrescription,
} from '@/lib/prescriptions'
import CameraCaptureModal from './CameraCaptureModal'
import { Modal } from './ui'

export default function PrescriptionModal({ open, onClose, initialDoctorId = '', initialTab = 'sheet' }) {
  const { user } = useAuth()
  const { items: meds } = useCollection('medications')
  const { items: doctors } = useCollection('doctors')
  const [profile, setProfile] = useState(null)
  const [tab, setTab] = useState(initialTab)
  const [doctorId, setDoctorId] = useState(initialDoctorId)
  const [lastOpen, setLastOpen] = useState(false)
  const [todayLabel] = useState(() => new Date().toLocaleDateString('pt-BR'))
  const [includePaused, setIncludePaused] = useState(false)
  const [customNotes, setCustomNotes] = useState('')
  const [busy, setBusy] = useState(false)

  // Saved prescription photos state
  const [savedPrints, setSavedPrints] = useState(() => listPrescriptions(user?.id))
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadDoctor, setUploadDoctor] = useState('')
  const [uploadExpires, setUploadExpires] = useState('')
  const [uploading, setUploading] = useState(false)
  const [zoomed, setZoomed] = useState(null)
  const [camOpen, setCamOpen] = useState(false)
  const fileRef = useRef(null)

  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      setTab(initialTab)
      setDoctorId(initialDoctorId)
      setSavedPrints(listPrescriptions(user?.id))
    }
  }

  useEffect(() => {
    if (!open) return
    getProfile().then(setProfile).catch(() => {})
  }, [open])

  useEffect(() => onPrescriptionsChange(() => setSavedPrints(listPrescriptions(user?.id))), [user?.id])

  const selectedDoctor = useMemo(() => doctors.find((d) => d.id === doctorId) || null, [doctors, doctorId])

  const filteredMeds = useMemo(() => {
    const base = includePaused ? meds : meds.filter((m) => m.active)
    if (!selectedDoctor) return base
    const needle = selectedDoctor.name.toLowerCase().replace(/^dra?\.?\s*/i, '').trim()
    return base.filter((m) => m.prescribed_by && m.prescribed_by.toLowerCase().includes(needle))
  }, [meds, includePaused, selectedDoctor])

  const grouped = useMemo(() => groupMedicationsByPeriod(filteredMeds), [filteredMeds])

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const buildPng = () => renderPrescriptionPng({
    patientName: user?.name,
    profile,
    medications: filteredMeds,
    doctors,
    selectedDoctor,
    customNotes: customNotes.trim(),
  })

  const handleDownloadPng = async () => {
    setBusy(true)
    try {
      const blob = await buildPng()
      const dateStr = new Date().toISOString().slice(0, 10)
      downloadBlob(blob, `receituario-medtracker-${dateStr}.png`)
      toast.success('Print do receituário baixado em PNG!')
    } catch {
      toast.error('Não foi possível gerar a imagem do receituário')
    } finally {
      setBusy(false)
    }
  }

  const handleSharePng = async () => {
    setBusy(true)
    try {
      const blob = await buildPng()
      const dateStr = new Date().toISOString().slice(0, 10)
      const file = new File([blob], `receituario-medtracker-${dateStr}.png`, { type: 'image/png' })
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `Receituário — ${user?.name || 'MedTracker Pro'}`,
          text: 'Receituário atualizado de medicamentos em uso.',
          files: [file],
        })
      } else {
        downloadBlob(blob, `receituario-medtracker-${dateStr}.png`)
        toast.success('Print salvo! Agora você pode enviar a imagem pelo WhatsApp.')
      }
    } catch {
      /* user cancelled share */
    } finally {
      setBusy(false)
    }
  }

  const handlePrintPdf = () => {
    document.body.classList.add('printing-prescription')
    const cleanup = () => document.body.classList.remove('printing-prescription')
    window.addEventListener('afterprint', cleanup, { once: true })
    setTimeout(() => {
      window.print()
      setTimeout(cleanup, 1500)
    }, 60)
  }

  const handleUploadPrint = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const image_data = await fileToCompressedDataUrl(file)
      savePrescription(user?.id, {
        title: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, '') || 'Receituário salvo',
        doctor_name: uploadDoctor.trim() || selectedDoctor?.name || '',
        expires_at: uploadExpires,
        medications: [],
        image_data,
      })
      setUploadTitle('')
      setUploadDoctor('')
      setUploadExpires('')
      toast.success('Print do receituário salvo na sua galeria!')
    } catch (e) {
      toast.error(e.message || 'Não foi possível salvar a imagem')
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        wide
        title="Print de Receituário"
        description="Gere uma imagem pronta para WhatsApp/impressão ou guarde fotos das receitas físicas."
      >
        <div className="flex gap-1 p-1 mb-5 rounded-full bg-bg border border-line w-fit">
          <button
            type="button"
            onClick={() => setTab('sheet')}
            className={`px-4 h-9 rounded-full text-xs font-medium flex items-center gap-1.5 ${tab === 'sheet' ? 'bg-brand text-on-brand' : 'text-sub hover:bg-muted'}`}
          >
            <FileText className="w-3.5 h-3.5" /> Gerar Receituário
          </button>
          <button
            type="button"
            onClick={() => setTab('archive')}
            className={`px-4 h-9 rounded-full text-xs font-medium flex items-center gap-1.5 ${tab === 'archive' ? 'bg-brand text-on-brand' : 'text-sub hover:bg-muted'}`}
          >
            <FileImage className="w-3.5 h-3.5" /> Receitas Salvas ({savedPrints.length})
          </button>
        </div>

        {tab === 'sheet' ? (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="label">Filtrar por médico</span>
                <select className="field mt-1.5" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                  <option value="">Todos os medicamentos ({meds.filter((m) => includePaused || m.active).length})</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}{d.specialty ? ` · ${d.specialty}` : ''}</option>
                  ))}
                </select>
              </label>
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-sm text-sub cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includePaused}
                    onChange={(e) => setIncludePaused(e.target.checked)}
                    className="w-4 h-4 accent-[rgb(var(--brand))] rounded"
                  />
                  Incluir medicamentos pausados
                </label>
              </div>
            </div>

            <label className="block">
              <span className="label">Observação extra no receituário (opcional)</span>
              <input
                className="field mt-1.5"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Ex.: Levar na consulta de retorno · medir pressão antes de dormir"
              />
            </label>

            {/* Live visual prescription preview */}
            <div className="rounded-3xl border border-line bg-bg overflow-hidden">
              <div className="bg-brand text-on-brand p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-widest opacity-80">MedTracker Pro · Gestão Clínica</div>
                  <div className="font-display text-xl font-semibold">Receituário e Posologia</div>
                </div>
                <div className="text-xs opacity-90">{todayLabel}</div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="rounded-2xl bg-surface border border-line p-3.5 text-sm">
                  <div className="font-medium text-ink">
                    {user?.name || 'Paciente'}
                    {profile?.birth_date && <span className="text-faint font-normal"> · nasc. {new Date(profile.birth_date + 'T12:00').toLocaleDateString('pt-BR')}</span>}
                    {profile?.blood_type && <span className="ml-2 chip border-danger/30 text-danger bg-danger/10">{profile.blood_type}</span>}
                  </div>
                  {profile?.allergies && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-danger bg-danger/10 rounded-xl px-2.5 py-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Alergias: {profile.allergies}
                    </div>
                  )}
                  {selectedDoctor && (
                    <div className="mt-2 pt-2 border-t border-line text-xs text-sub flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5 text-brand" />
                      <span><b>{selectedDoctor.name}</b>{[selectedDoctor.specialty, selectedDoctor.crm && `CRM ${selectedDoctor.crm}`, selectedDoctor.phone && formatPhone(selectedDoctor.phone)].filter(Boolean).join(' · ')}</span>
                    </div>
                  )}
                </div>

                {filteredMeds.length === 0 ? (
                  <p className="text-sm text-faint py-4 text-center">Nenhum medicamento encontrado com este filtro.</p>
                ) : (
                  <>
                    <ul className="space-y-2">
                      {filteredMeds.map((m, idx) => {
                        const times = m.as_needed ? ['Se necessário'] : medTimes(m)
                        return (
                          <li key={m.id} className="rounded-2xl bg-surface border border-line p-3.5 text-sm">
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-medium text-ink">{idx + 1}. {m.name}</div>
                              {!m.active && <span className="chip border-line text-faint">pausado</span>}
                            </div>
                            <div className="text-xs text-faint mt-1">
                              {[m.dosage, m.form, times.length ? `Horários: ${times.join(' · ')}` : '', m.with_food ? 'Com alimento' : ''].filter(Boolean).join(' · ')}
                            </div>
                            {m.notes && <div className="text-xs text-accent mt-1">Obs.: {m.notes}</div>}
                          </li>
                        )
                      })}
                    </ul>

                    <div className="rounded-2xl bg-muted/70 p-3.5">
                      <div className="label mb-2">Quadro de horários do dia</div>
                      <div className="grid sm:grid-cols-2 gap-2 text-xs">
                        {Object.entries(grouped).filter(([, arr]) => arr.length > 0).map(([period, arr]) => (
                          <div key={period} className="bg-surface rounded-xl p-2.5 border border-line">
                            <div className="font-semibold text-brand">{period}</div>
                            <ul className="mt-1 space-y-0.5 text-sub">
                              {arr.map((entry, idx) => (
                                <li key={`${entry.med.id}-${idx}`} className="tabular-nums">
                                  <b>{entry.time}</b> — {entry.med.name}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button" onClick={handleDownloadPng} disabled={busy} className="btn-primary flex-1 sm:flex-initial">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Baixar Print (PNG)
              </button>
              <button type="button" onClick={handleSharePng} disabled={busy} className="btn-outline">
                <Share2 className="w-4 h-4" /> Compartilhar
              </button>
              <button type="button" onClick={handlePrintPdf} className="btn-outline">
                <Printer className="w-4 h-4" /> Imprimir / PDF
              </button>
              {profile?.pharmacy?.phone && (
                <a
                  href={whatsappHref(
                    profile.pharmacy.phone,
                    `Olá${profile.pharmacy.name ? ` (${profile.pharmacy.name})` : ''}, segue a lista de medicamentos de ${user?.name || 'paciente'}:\n${filteredMeds.map((m) => `• ${m.name}${m.dosage ? ` — ${m.dosage}` : ''}`).join('\n')}`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline text-ok border-ok/30 hover:bg-ok/10"
                >
                  <MessageCircle className="w-4 h-4" /> Enviar p/ Farmácia
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-3xl border border-dashed border-line bg-bg p-4 sm:p-5 space-y-3">
              <div className="text-sm font-medium text-brand flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> Guardar foto ou print de receita física
              </div>
              <p className="text-xs text-faint">
                Salve fotos de receituários médicos neste aparelho para mostrar na farmácia ou em consultas, mesmo sem internet.
              </p>
              <div className="grid sm:grid-cols-3 gap-2.5">
                <input
                  className="field"
                  placeholder="Nome da receita (ex.: Cardiologia)"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                />
                <input
                  className="field"
                  placeholder="Médico (opcional)"
                  value={uploadDoctor}
                  onChange={(e) => setUploadDoctor(e.target.value)}
                  list="rx-doc-list"
                />
                <input
                  type="date"
                  className="field"
                  title="Validade da receita (opcional)"
                  aria-label="Validade da receita"
                  value={uploadExpires}
                  onChange={(e) => setUploadExpires(e.target.value)}
                />
                <datalist id="rx-doc-list">
                  {doctors.map((d) => <option key={d.id} value={d.name} />)}
                </datalist>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={uploading} onClick={() => setCamOpen(true)} className="btn-primary btn-sm">
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />} Fotografar receita
                </button>
                <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="btn-outline btn-sm">
                  <Upload className="w-4 h-4" /> Enviar print / foto
                </button>
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { handleUploadPrint(e.target.files?.[0]); e.target.value = '' }} />
              <CameraCaptureModal
                open={camOpen}
                onClose={() => setCamOpen(false)}
                onCapture={handleUploadPrint}
                title="Fotografar receita médica"
                hint="Enquadre a receita inteira em local claro e toque em Capturar foto."
              />
            </div>

            {savedPrints.length === 0 ? (
              <p className="text-sm text-faint text-center py-6">Nenhum print de receita salvo ainda.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {savedPrints.map((item) => (
                  <article key={item.id} className="rounded-2xl border border-line bg-bg overflow-hidden flex flex-col">
                    {item.image_data && (
                      <button type="button" onClick={() => setZoomed(item)} className="relative group block w-full h-40 bg-surface overflow-hidden">
                        <img src={item.image_data} alt={item.title} className="w-full h-full object-cover" />
                        <span className="absolute right-2 bottom-2 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center opacity-90 group-hover:scale-105 transition">
                          <ZoomIn className="w-4 h-4" />
                        </span>
                      </button>
                    )}
                    <div className="p-3.5 flex-1 flex flex-col">
                      <div className="font-medium text-sm truncate">{item.title}</div>
                      <div className="text-xs text-faint mt-0.5">
                        {[item.doctor_name, item.date ? new Date(item.date + 'T12:00').toLocaleDateString('pt-BR') : ''].filter(Boolean).join(' · ')}
                      </div>
                      {item.expires_at && (() => {
                        const days = Math.round((new Date(`${item.expires_at}T00:00`) - new Date(new Date().toDateString())) / 86400000)
                        const label = days < 0 ? 'Receita vencida' : days === 0 ? 'Vence hoje' : `Vence em ${days}d`
                        const cls = days <= 7 ? 'border-danger/30 text-danger bg-danger/10' : 'border-line text-sub'
                        return <span className={`chip mt-1.5 w-fit ${cls}`}>{label}</span>
                      })()}
                      {item.medications?.length > 0 && (
                        <div className="text-xs text-sub mt-1.5 line-clamp-2">{item.medications.join(', ')}</div>
                      )}
                      <div className="mt-auto pt-3 flex gap-2">
                        {item.image_data && (
                          <a href={item.image_data} download={`${item.title.toLowerCase().replace(/\s+/g, '-')}.jpg`} className="btn-outline btn-sm flex-1">
                            <Download className="w-3.5 h-3.5" /> Baixar
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => { if (window.confirm('Remover este print salvo?')) removePrescription(user?.id, item.id) }}
                          className="btn-danger btn-sm px-3"
                          aria-label="Excluir print"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Dedicated clean A4 print portal when user clicks Imprimir / PDF inside modal */}
      {open && createPortal(
        <div className="prescription-print-portal hidden p-8 bg-white text-black">
          <div className="border-b-2 border-[#1A4331] pb-4 mb-5 flex justify-between items-end">
            <div>
              <div className="text-xs uppercase tracking-widest text-gray-500">MedTracker Pro · Gestão Clínica</div>
              <h1 className="text-2xl font-bold text-[#1A4331]">Receituário e Posologia</h1>
            </div>
            <div className="text-sm text-gray-600">Emitido em {todayLabel}</div>
          </div>
          <div className="mb-5 p-3 border border-gray-300 rounded-lg text-sm">
            <div><b>Paciente:</b> {user?.name || 'Paciente'}{profile?.birth_date ? ` · Nasc.: ${new Date(profile.birth_date + 'T12:00').toLocaleDateString('pt-BR')}` : ''}{profile?.blood_type ? ` · Tipo ${profile.blood_type}` : ''}</div>
            {profile?.allergies && <div className="text-red-700 font-bold mt-1">⚠ Alergias: {profile.allergies}</div>}
            {profile?.conditions && <div className="mt-1"><b>Condições:</b> {profile.conditions}</div>}
            {selectedDoctor && <div className="mt-1"><b>Médico:</b> {selectedDoctor.name}{selectedDoctor.crm ? ` (CRM ${selectedDoctor.crm})` : ''}{selectedDoctor.phone ? ` · Tel: ${formatPhone(selectedDoctor.phone)}` : ''}</div>}
          </div>
          <h2 className="text-lg font-semibold mb-2">Medicamentos ({filteredMeds.length})</h2>
          <ol className="space-y-2 mb-6">
            {filteredMeds.map((m, i) => {
              const times = m.as_needed ? ['Se necessário'] : medTimes(m)
              return (
                <li key={m.id} className="p-3 border border-gray-300 rounded-lg text-sm">
                  <div className="font-bold">{i + 1}. {m.name} {m.dosage ? `— ${m.dosage}` : ''}</div>
                  <div className="text-gray-700">{[m.form, times.length ? `Horários: ${times.join(', ')}` : '', m.with_food ? 'Tomar com alimento' : '', m.prescribed_by ? `Prescrito por: ${m.prescribed_by}` : ''].filter(Boolean).join(' · ')}</div>
                  {m.notes && <div className="text-gray-800 mt-1">Obs.: {m.notes}</div>}
                </li>
              )
            })}
          </ol>
          {customNotes && <div className="p-3 border border-gray-300 rounded-lg text-sm mb-6"><b>Observações:</b> {customNotes}</div>}
          <div className="text-xs text-gray-500 border-t border-gray-300 pt-3 flex justify-between">
            <span>Emergência: SAMU 192 · Disque-Intoxicação 0800 722 6001</span>
            <span>Assinatura / Carimbo: ___________________________</span>
          </div>
        </div>,
        document.body,
      )}

      {/* Fullscreen zoom viewer for saved prescription photo */}
      <Modal open={!!zoomed} onClose={() => setZoomed(null)} wide title={zoomed?.title || 'Receituário'}>
        {zoomed?.image_data && (
          <div className="space-y-4">
            <img src={zoomed.image_data} alt={zoomed.title} className="w-full max-h-[65vh] object-contain rounded-2xl bg-bg" />
            <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-faint">
              <span>{[zoomed.doctor_name, zoomed.date ? new Date(zoomed.date + 'T12:00').toLocaleDateString('pt-BR') : ''].filter(Boolean).join(' · ')}</span>
              <a href={zoomed.image_data} download={`${(zoomed.title || 'receita').toLowerCase().replace(/\s+/g, '-')}.jpg`} className="btn-primary btn-sm">
                <Download className="w-3.5 h-3.5" /> Baixar imagem
              </a>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

