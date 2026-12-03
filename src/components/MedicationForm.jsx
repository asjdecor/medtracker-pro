import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, BadgeCheck, Camera, Plus, Trash2, Upload, X } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { db } from '@/lib/db'
import { medTimes } from '@/lib/schedule'
import { useCollection } from '@/lib/hooks'
import { BRAZILIAN_MEDICATIONS, findMedicationInfo, suggestMedicationMatches } from '@/lib/brazilianMedDictionary'
import { findDuplicateIngredients } from '@/lib/clinicalRules'
import { compressMedBoxPhoto, getMedPhoto, setMedPhoto } from '@/lib/medPhotos'
import CameraCaptureModal from './CameraCaptureModal'
import { Field, Modal, Toggle, VoiceButton } from './ui'

export const FORMS = ['comprimido', 'cápsula', 'gotas', 'xarope', 'solução', 'injeção', 'pomada/creme', 'inalador', 'adesivo', 'outro']
const WEEKDAYS = [[0, 'Dom'], [1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb']]

export const EMPTY_MED = {
  name: '', dosage: '', form: 'comprimido', schedule: 'times', times: ['08:00'], frequency_hours: 8, first_time: '08:00',
  start_date: '', end_date: '', with_food: false, as_needed: false, stock_qty: '', dose_qty: 1, low_stock_days: 7,
  prescribed_by: '', notes: '', active: true, days_of_week: [], alternate_days: false,
}

const normalize = (m) => {
  const legacy = m.id && !m.schedule ? (m.times?.length ? 'times' : 'interval') : null
  const schedule = m.as_needed ? 'prn' : m.schedule || legacy || EMPTY_MED.schedule
  return {
    ...EMPTY_MED,
    ...m,
    schedule,
    times: m.times?.length ? m.times : schedule === 'times' ? ['08:00'] : [],
    days_of_week: Array.isArray(m.days_of_week) ? m.days_of_week : [],
    alternate_days: Boolean(m.alternate_days),
  }
}

export default function MedicationForm({ open, onClose, initial, onSaved }) {
  const { user } = useAuth()
  const [form, setForm] = useState(EMPTY_MED)
  const [newTime, setNewTime] = useState('12:00')
  const [photo, setPhoto] = useState(null)
  const [photoDirty, setPhotoDirty] = useState(false)
  const [camOpen, setCamOpen] = useState(false)
  const photoFileRef = useRef(null)
  const { items: doctors } = useCollection('doctors')
  const { items: allMeds } = useCollection('medications')
  const editing = Boolean(initial?.id)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  useEffect(() => {
    if (!open) return
    setForm(normalize(initial || {}))
    setPhoto(initial?.id ? getMedPhoto(user?.id, initial.id) : null)
    setPhotoDirty(false)
  }, [open, initial, user?.id])

  const addTime = () => {
    if (!/^\d{2}:\d{2}$/.test(newTime)) return
    if (form.times.includes(newTime)) return toast.error('Esse horário já está na lista')
    set({ times: [...form.times, newTime].sort() })
  }

  const toggleDay = (dayIndex) => {
    const cur = form.days_of_week || []
    set({
      days_of_week: cur.includes(dayIndex) ? cur.filter((d) => d !== dayIndex) : [...cur, dayIndex].sort(),
      alternate_days: false,
    })
  }

  const pickPhoto = async (file) => {
    if (!file) return
    try {
      const dataUrl = await compressMedBoxPhoto(file)
      setPhoto(dataUrl)
      setPhotoDirty(true)
    } catch (e) {
      toast.error(e.message || 'Não foi possível carregar a foto')
    }
  }

  const duplicates = findDuplicateIngredients(allMeds, form.name, initial?.id)
  const medInfo = findMedicationInfo(form.name)

  const save = async () => {
    if (!form.name.trim()) return toast.error('Informe o nome do medicamento')
    if (form.schedule === 'times' && !form.times.length) return toast.error('Adicione pelo menos um horário')
    if (form.schedule === 'interval' && !(form.frequency_hours > 0 && form.frequency_hours <= 24)) return toast.error('Intervalo deve ser entre 1 e 24 horas')
    if (form.end_date && form.start_date && form.end_date < form.start_date) return toast.error('A data final é anterior à inicial')
    const payload = {
      ...form,
      name: form.name.trim(),
      as_needed: form.schedule === 'prn',
      times: form.schedule === 'times' ? form.times : [],
      frequency_hours: form.schedule === 'interval' ? Number(form.frequency_hours) : form.schedule === 'times' && form.times.length ? Math.round(24 / form.times.length) : 0,
      stock_qty: form.stock_qty === '' ? '' : Math.max(0, Number(form.stock_qty)),
      dose_qty: Math.max(0.25, Number(form.dose_qty) || 1),
      days_of_week: form.schedule === 'prn' ? [] : (form.days_of_week || []),
      alternate_days: form.schedule === 'prn' ? false : Boolean(form.alternate_days),
    }
    try {
      const saved = editing ? await db.update('medications', initial.id, { ...initial, ...payload }) : await db.create('medications', payload)
      if (photoDirty && saved?.id) setMedPhoto(user?.id, saved.id, photo)
      toast.success(editing ? 'Medicamento atualizado' : 'Medicamento adicionado')
      onSaved?.(saved)
      onClose()
    } catch { toast.error('Não foi possível salvar') }
  }

  const preview = form.schedule === 'interval' ? medTimes({ frequency_hours: form.frequency_hours, first_time: form.first_time }) : []

  return (
    <Modal open={open} onClose={onClose} wide title={editing ? 'Editar medicamento' : 'Novo medicamento'}
      description="Horários, foto da caixa, frequência e estoque. Você pode pausar sem excluir."
      footer={<><button className="btn-ghost" onClick={onClose}>Cancelar</button><button className="btn-primary" onClick={save}>Salvar</button></>}>
      <div className="grid gap-4">
        <Field label="Nome e concentração">
          <input className="field" list="br-meds-list" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Losartana 50 mg" autoFocus />
          <datalist id="br-meds-list">
            {BRAZILIAN_MEDICATIONS.flatMap((m) => m.dosages.map((d) => `${m.name} ${d}`)).map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          {medInfo?.farmaciaPopular && (
            <span className="mt-2 inline-flex items-center gap-1 text-xs text-ok font-medium">
              <BadgeCheck className="w-3.5 h-3.5" /> Disponível na Farmácia Popular (SUS)
            </span>
          )}
          {duplicates.length > 0 && (
            <div className="mt-2 flex items-start gap-2 rounded-2xl bg-warn/10 text-warn text-xs p-3">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Atenção: você já tem <b>{duplicates.map((d) => d.name).join(', ')}</b> em uso com o mesmo princípio ativo. Confira para evitar dose dupla.
              </span>
            </div>
          )}
          {!editing && form.name.trim().length >= 2 && (() => {
            const matches = suggestMedicationMatches(form.name, 3)
            if (!matches.length || matches.some((m) => form.name.toLowerCase().includes(m.name.toLowerCase()))) return null
            return (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {matches.map((m) => (
                  <button key={m.name} type="button"
                    onClick={() => set({ name: `${m.name} ${m.dosages[0] || ''}`.trim(), form: m.form })}
                    className="px-2.5 py-0.5 rounded-full text-xs border border-line bg-bg text-brand hover:bg-muted">
                    {m.name} ({m.dosages[0] || m.form})
                  </button>
                ))}
              </div>
            )
          })()}
        </Field>

        {/* Box / pill visual reference photo */}
        <div className="rounded-2xl border border-line bg-bg p-3.5 flex flex-wrap items-center gap-3">
          {photo ? (
            <img src={photo} alt="Foto da caixa do medicamento" className="w-16 h-16 rounded-2xl object-cover border border-line bg-surface shrink-0" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-muted text-brand flex items-center justify-center shrink-0">
              <Camera className="w-6 h-6" />
            </div>
          )}
          <div className="flex-1 min-w-[160px]">
            <div className="text-sm font-medium">Foto da caixa ou comprimido</div>
            <div className="text-xs text-faint">Ajuda a identificar o remédio certo na hora de tomar.</div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setCamOpen(true)} className="btn-outline btn-sm"><Camera className="w-3.5 h-3.5" /> Foto</button>
            <button type="button" onClick={() => photoFileRef.current?.click()} className="btn-outline btn-sm"><Upload className="w-3.5 h-3.5" /> Galeria</button>
            {photo && (
              <button type="button" onClick={() => { setPhoto(null); setPhotoDirty(true) }} className="btn-danger btn-sm px-2.5" aria-label="Remover foto">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <input ref={photoFileRef} type="file" accept="image/*" hidden onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = '' }} />
          <CameraCaptureModal
            open={camOpen}
            onClose={() => setCamOpen(false)}
            onCapture={pickPhoto}
            title="Foto da caixa ou comprimido"
            hint="Enquadre o rótulo da caixa ou o comprimido para identificá-lo facilmente."
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Dose por tomada"><input className="field" value={form.dosage} onChange={(e) => set({ dosage: e.target.value })} placeholder="1 comprimido" /></Field>
          <Field label="Forma">
            <select className="field" value={form.form} onChange={(e) => set({ form: e.target.value })}>
              {FORMS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </Field>
        </div>

        <div>
          <span className="label">Como tomar</span>
          <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup">
            {[['times', 'Horários fixos'], ['interval', 'A cada X horas'], ['prn', 'Se necessário']].map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={form.schedule === v} onClick={() => set({ schedule: v })}
                className={`h-10 rounded-full text-xs font-medium border transition-colors ${form.schedule === v ? 'bg-brand text-on-brand border-brand' : 'border-line text-sub hover:bg-muted'}`}>{l}</button>
            ))}
          </div>
        </div>

        {form.schedule === 'times' && (
          <Field label="Horários">
            <div className="flex flex-wrap gap-2">
              {form.times.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 pl-3 pr-1 py-1 rounded-full bg-muted text-brand text-sm tabular-nums">
                  {t}
                  <button type="button" onClick={() => set({ times: form.times.filter((x) => x !== t) })} className="p-1 rounded-full hover:bg-line" aria-label={`Remover ${t}`}><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input type="time" className="field w-36" value={newTime} onChange={(e) => setNewTime(e.target.value)} aria-label="Novo horário" />
              <button type="button" onClick={addTime} className="btn-outline"><Plus className="w-4 h-4" />Adicionar</button>
            </div>
          </Field>
        )}
        {form.schedule === 'interval' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Intervalo (horas)"><input type="number" min="1" max="24" className="field" value={form.frequency_hours} onChange={(e) => set({ frequency_hours: e.target.value })} /></Field>
            <Field label="Primeira dose"><input type="time" className="field" value={form.first_time} onChange={(e) => set({ first_time: e.target.value })} /></Field>
            {preview.length > 0 && <p className="col-span-2 text-xs text-faint -mt-1">Horários: {preview.join(' · ')}</p>}
          </div>
        )}

        {form.schedule !== 'prn' && (
          <div className="rounded-2xl border border-line p-3.5 space-y-3">
            <div>
              <span className="label">Frequência de dias</span>
              <p className="text-xs text-faint mt-0.5">Deixe vazio para tomar todos os dias, ou marque dias específicos (ex.: só segunda-feira).</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {WEEKDAYS.map(([idx, label]) => {
                  const on = (form.days_of_week || []).includes(idx)
                  return (
                    <button key={idx} type="button" onClick={() => toggleDay(idx)}
                      className={`h-8 px-3 rounded-full text-xs font-medium border transition ${on ? 'bg-brand text-on-brand border-brand' : 'border-line text-sub hover:bg-muted'}`}>
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
            <Toggle
              id="alt-days"
              checked={form.alternate_days}
              onChange={(v) => set({ alternate_days: v, days_of_week: v ? [] : form.days_of_week })}
              label="Dias alternados (dia sim, dia não)"
              description="Conta a partir da data de início do tratamento"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Início"><input type="date" className="field" value={form.start_date} onChange={(e) => set({ start_date: e.target.value })} /></Field>
          <Field label="Fim (opcional)" hint="Vazio = uso contínuo"><input type="date" className="field" value={form.end_date} onChange={(e) => set({ end_date: e.target.value })} /></Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Estoque" hint="unidades"><input type="number" min="0" className="field" value={form.stock_qty} onChange={(e) => set({ stock_qty: e.target.value })} placeholder="30" /></Field>
          <Field label="Por dose" hint="unidades"><input type="number" min="0.25" step="0.25" className="field" value={form.dose_qty} onChange={(e) => set({ dose_qty: e.target.value })} /></Field>
          <Field label="Avisar com" hint="dias restantes"><input type="number" min="1" className="field" value={form.low_stock_days} onChange={(e) => set({ low_stock_days: e.target.value })} /></Field>
        </div>

        <Field label="Prescrito por">
          <input className="field" list="doctor-names" value={form.prescribed_by} onChange={(e) => set({ prescribed_by: e.target.value })} placeholder="Dr(a). …" />
          <datalist id="doctor-names">{doctors.map((d) => <option key={d.id} value={d.name} />)}</datalist>
        </Field>
        <Field
          label="Observações / desmame"
          aside={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => set({ notes: `${form.notes ? `${form.notes.trim()}\n` : ''}Desmame: 2 comp por 3 dias → 1 comp por 3 dias → ½ comp por 3 dias.` })}
                className="text-[11px] font-medium text-brand hover:underline"
              >
                + modelo de desmame
              </button>
              <VoiceButton value={form.notes} onChange={(v) => set({ notes: v })} />
            </div>
          }
        >
          <textarea className="field" rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Tomar após o café… (ou toque no microfone)" />
        </Field>
        <Toggle id="with-food" checked={form.with_food} onChange={(v) => set({ with_food: v })} label="Tomar com alimento" description="Mostra o aviso no lembrete" />
        <Toggle id="active" checked={form.active} onChange={(v) => set({ active: v })} label="Em uso" description="Aparece no painel e gera lembretes" />
      </div>
    </Modal>
  )
}
