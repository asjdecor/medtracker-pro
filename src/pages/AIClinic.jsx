import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Sparkles, Upload, Camera, FileText, Loader2, ShieldAlert, Plus, UserPlus, RefreshCw, Send, Mic, MicOff,
  Volume2, VolumeX, KeyRound, AlertTriangle, CheckCheck, Eye, BookmarkPlus, Printer, RotateCw, Contrast, BookOpen, Wand2,
} from 'lucide-react'
import { analyzePrescription, analyzeRecord, checkInteractions, chat, aiReady, getAISettings, PROVIDERS } from '@/lib/ai'
import { useAuth } from '@/lib/auth'
import { db, getProfile } from '@/lib/db'
import { useCollection } from '@/lib/hooks'
import { generateEnhancedPreviewUrl } from '@/lib/imageEnhancer'
import { decodePrescriptionLineOffline, MEDICAL_ABBREVIATIONS, suggestMedicationMatches } from '@/lib/brazilianMedDictionary'
import { extractTextFromPdfFile } from '@/lib/pdfTextExtractor'
import { fileToCompressedDataUrl, savePrescription } from '@/lib/prescriptions'
import { useDictation, speak, stopSpeaking, ttsSupported } from '@/lib/voice'
import MedicationForm from '@/components/MedicationForm'
import PrescriptionModal from '@/components/PrescriptionModal'
import CameraCaptureModal from '@/components/CameraCaptureModal'
import { PageHeader, SEVERITY } from '@/components/ui'

const TABS = [
  ['rx', 'Receita'],
  ['record', 'Exame / prontuário'],
  ['inter', 'Interações'],
  ['chat', 'Assistente'],
]

function Disclaimer() {
  return (
    <p className="flex items-start gap-2 text-xs text-faint mt-4">
      <ShieldAlert className="w-4 h-4 shrink-0 text-accent" />
      A IA pode errar, principalmente com letra difícil. Confira cada item com a receita original e com seu médico ou farmacêutico.
    </p>
  )
}

function UploadZone({ file, onFile, camera, rotation = 0, onRotate, enhancedMode = false, onToggleEnhanced }) {
  const input = useRef(null)
  const [camOpen, setCamOpen] = useState(false)
  const [drag, setDrag] = useState(false)
  const [preview, setPreview] = useState(null)
  const [enhancedPreview, setEnhancedPreview] = useState(null)
  const [enhancing, setEnhancing] = useState(false)

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) { setPreview(null); setEnhancedPreview(null); return }
    const u = URL.createObjectURL(file); setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  useEffect(() => {
    let active = true
    if (!enhancedMode || !file || !file.type.startsWith('image/')) {
      setEnhancedPreview(null)
      return
    }
    setEnhancing(true)
    generateEnhancedPreviewUrl(file, rotation)
      .then((url) => { if (active) setEnhancedPreview(url) })
      .catch(() => { if (active) setEnhancedPreview(null) })
      .finally(() => { if (active) setEnhancing(false) })
    return () => { active = false }
  }, [enhancedMode, file, rotation])

  const pick = (f) => { if (f) { if (f.size > 20e6) return toast.error('Arquivo maior que 20 MB'); onFile(f) } }
  const isImage = Boolean(file && file.type.startsWith('image/'))

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]) }}
      className={`rounded-3xl border-2 border-dashed p-6 text-center transition-colors ${drag ? 'border-brand bg-muted' : 'border-line bg-bg'}`}
    >
      {preview ? (
        <div className="relative inline-block max-w-full overflow-hidden rounded-2xl bg-surface">
          <img
            src={enhancedMode && enhancedPreview ? enhancedPreview : preview}
            alt="Pré-visualização da receita"
            style={!enhancedMode && rotation ? { transform: `rotate(${rotation}deg)` } : undefined}
            className="mx-auto max-h-64 rounded-2xl object-contain transition-transform"
          />
          {enhancing && (
            <div className="absolute inset-0 bg-black/35 flex items-center justify-center text-white text-xs gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Realçando letra…
            </div>
          )}
        </div>
      ) : file ? (
        <div className="flex flex-col items-center gap-2 text-sub"><FileText className="w-10 h-10 text-brand" /><span className="text-sm">{file.name}</span></div>
      ) : (
        <div className="flex flex-col items-center gap-2 text-faint"><Upload className="w-8 h-8 text-brand" /><span className="text-sm">Arraste a foto ou PDF aqui</span></div>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {camera && <button type="button" onClick={() => setCamOpen(true)} className="btn-primary btn-sm"><Camera className="w-4 h-4" />Tirar foto</button>}
        <button type="button" onClick={() => input.current?.click()} className="btn-outline btn-sm"><Upload className="w-4 h-4" />{file ? 'Trocar arquivo' : 'Escolher arquivo'}</button>
        {isImage && onRotate && (
          <button type="button" onClick={onRotate} className="btn-outline btn-sm" title="Girar foto 90°">
            <RotateCw className="w-4 h-4" /> Girar
          </button>
        )}
        {isImage && onToggleEnhanced && (
          <button
            type="button"
            onClick={onToggleEnhanced}
            className={`btn btn-sm ${enhancedMode ? 'bg-brand text-on-brand' : 'border border-line bg-surface text-brand hover:bg-muted'}`}
            title="Aumenta o contraste da tinta para enxergar melhor letra cursiva fraca"
          >
            <Contrast className="w-4 h-4" /> {enhancedMode ? 'Realce ativo' : 'Realçar letra'}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*,application/pdf" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      {camera && (
        <CameraCaptureModal
          open={camOpen}
          onClose={() => setCamOpen(false)}
          onCapture={(f) => pick(f)}
          title="Fotografar receita ou exame"
          hint="Enquadre o documento bem iluminado e toque em Capturar foto."
        />
      )}
    </div>
  )
}

function ListBlock({ title, items, tone }) {
  if (!items?.length) return null
  return (
    <div className="mt-5">
      <div className={`label ${tone === 'danger' ? '!text-danger' : ''}`}>{title}</div>
      <ul className="mt-2 space-y-1.5">{items.map((x, i) => <li key={i} className="text-sm flex gap-2"><span className="text-faint">•</span>{x}</li>)}</ul>
    </div>
  )
}

const CONFIDENCE = {
  alta: { label: 'Leitura nítida', cls: 'border-ok/30 text-ok bg-ok/10' },
  media: { label: 'Conferir letra', cls: 'border-warn/30 text-warn bg-warn/10' },
  baixa: { label: 'Letra difícil', cls: 'border-danger/30 text-danger bg-danger/10' },
}

// Offline/manual handwriting decoder + Brazilian clinical dictionary helper
function OfflineHandwritingDecoder({ onPickMed, initialText = '' }) {
  const [text, setText] = useState(initialText)
  const [lastInitial, setLastInitial] = useState(initialText)
  if (initialText !== lastInitial) {
    setLastInitial(initialText)
    if (initialText) setText(initialText)
  }
  const [showAbbr, setShowAbbr] = useState(false)
  const [decoded, setDecoded] = useState([])

  const suggestions = suggestMedicationMatches(text, 5)

  const decodeLines = () => {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
    if (!lines.length) return toast.error('Digite o trecho que você conseguiu ler da receita')
    const out = lines.map(decodePrescriptionLineOffline).filter(Boolean)
    setDecoded(out)
    if (out.length) toast.success(`${out.length} linha(s) decodificada(s) localmente`)
  }

  return (
    <div className="card p-5 sm:p-6 mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="label">Funciona 100% offline</span>
          <h3 className="font-display text-lg font-medium text-brand mt-0.5">Decifrador de letra e abreviações médicas</h3>
        </div>
        <button type="button" onClick={() => setShowAbbr(!showAbbr)} className="btn-outline btn-sm">
          <BookOpen className="w-3.5 h-3.5" /> {showAbbr ? 'Ocultar siglas' : 'Ver siglas (VO, 12/12h, ACM)'}
        </button>
      </div>
      <p className="text-xs text-faint mt-1">
        Digite as primeiras letras ou siglas que conseguir ler (ex.: <code className="text-sub">lozart 50 1cp 12/12h</code> ou <code className="text-sub">ompraz 20 jejum</code>).
      </p>

      <div className="mt-3 flex flex-col sm:flex-row gap-2">
        <textarea
          className="field flex-1"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ex.: Losart 50mg 1cp VO 12/12h uso continuo&#10;Metform 850 1cp apos almoco"
        />
        <button type="button" onClick={decodeLines} className="btn-primary sm:self-end shrink-0">
          <Wand2 className="w-4 h-4" /> Decifrar texto
        </button>
      </div>

      {suggestions.length > 0 && (
        <div className="mt-3">
          <div className="label mb-1.5">Sugestões no dicionário brasileiro</div>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((med) => (
              <button
                key={med.name}
                type="button"
                onClick={() => onPickMed({
                  name: `${med.name} ${med.dosages[0] || ''}`.trim(),
                  dosage: `1 ${med.form}`,
                  form: med.form,
                  frequency_hours: 24,
                  times: ['08:00'],
                  duration_days: 0,
                  instructions: '',
                  with_food: false,
                  as_needed: false,
                })}
                className="px-3 py-1 rounded-full text-xs border border-brand/30 bg-muted text-brand hover:bg-brand hover:text-on-brand transition"
              >
                + {med.name} ({med.dosages[0] || med.form})
              </button>
            ))}
          </div>
        </div>
      )}

      {decoded.length > 0 && (
        <ul className="mt-4 space-y-2">
          {decoded.map((item, idx) => (
            <li key={idx} className="p-3.5 rounded-2xl border border-line bg-bg flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-medium text-sm">{item.name}</div>
                <div className="text-xs text-faint mt-0.5">
                  {[item.dosage, item.as_needed ? 'se necessário' : item.times?.join(' · '), item.with_food ? 'com alimento' : '', item.duration_days ? `${item.duration_days} dias` : 'uso contínuo'].filter(Boolean).join(' · ')}
                </div>
                {item.instructions && <div className="text-xs text-sub mt-1">{item.instructions}</div>}
              </div>
              <button type="button" onClick={() => onPickMed(item)} className="btn-outline btn-sm shrink-0">
                <Eye className="w-3.5 h-3.5" /> Revisar e salvar
              </button>
            </li>
          ))}
        </ul>
      )}

      {showAbbr && (
        <div className="mt-4 pt-4 border-t border-line grid sm:grid-cols-2 gap-2 text-xs">
          {MEDICAL_ABBREVIATIONS.map((a) => (
            <div key={a.abbr} className="rounded-xl bg-bg border border-line px-3 py-2">
              <span className="font-semibold text-brand">{a.abbr}</span> — <span className="text-sub">{a.meaning}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- Prescription ----------
function PrescriptionPanel({ initialFile = null }) {
  const { user } = useAuth()
  const { items: doctors } = useCollection('doctors')
  const { items: meds } = useCollection('medications')
  const [file, setFile] = useState(initialFile)
  const [rotation, setRotation] = useState(0)
  const [enhancedMode, setEnhancedMode] = useState(Boolean(initialFile))
  const [busy, setBusy] = useState(false)
  const [savingPrint, setSavingPrint] = useState(false)
  const [printSaved, setPrintSaved] = useState(false)
  const [rxOpen, setRxOpen] = useState(false)
  const [result, setResult] = useState(null)
  const [draft, setDraft] = useState(null)
  const [added, setAdded] = useState(new Set())

  const run = async () => {
    if (!file) return toast.error('Envie a foto ou PDF da receita')
    setBusy(true); setResult(null); setAdded(new Set())
    try {
      const profile = await getProfile()
      setResult(await analyzePrescription(file, { rotationDeg: rotation, knownMeds: meds, profile }))
    }
    catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }

  const swapMedicationName = (index, newName) => {
    setResult((cur) => {
      if (!cur) return cur
      const nextMeds = cur.medications.map((item, idx) => (idx === index ? { ...item, name: newName, confidence: 'alta' } : item))
      return { ...cur, medications: nextMeds }
    })
    toast.success(`Substituído por "${newName}"`)
  }

  const savePrintToGallery = async () => {
    if (!file || !file.type.startsWith('image/')) {
      return toast.error('Para guardar na galeria de prints, envie uma imagem (JPG, PNG ou print).')
    }
    setSavingPrint(true)
    try {
      const image_data = await fileToCompressedDataUrl(file)
      savePrescription(user?.id, {
        title: result?.doctor_name ? `Receita · ${result.doctor_name}` : file.name.replace(/\.[^.]+$/, '') || 'Receita médica',
        doctor_name: result?.doctor_name || '',
        doctor_crm: result?.doctor_crm || '',
        date: result?.date || new Date().toISOString().slice(0, 10),
        medications: (result?.medications || []).map((m) => [m.name, m.dosage].filter(Boolean).join(' ')),
        notes: result?.notes || '',
        image_data,
      })
      setPrintSaved(true)
      toast.success('Print da receita salvo na galeria!')
    } catch (e) {
      toast.error(e.message || 'Não foi possível salvar o print')
    } finally {
      setSavingPrint(false)
    }
  }

  const toMed = (m) => ({
    name: m.name, dosage: m.dosage, form: m.form || 'comprimido', notes: m.instructions,
    with_food: m.with_food, schedule: m.as_needed ? 'prn' : m.times?.length ? 'times' : m.frequency_hours ? 'interval' : 'times',
    times: m.times || [], frequency_hours: m.frequency_hours || 8, first_time: m.times?.[0] || '08:00',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: m.duration_days > 0 ? new Date(Date.now() + (m.duration_days - 1) * 864e5).toISOString().slice(0, 10) : '',
    prescribed_by: result?.doctor_name || '', active: true, dose_qty: 1, stock_qty: '', low_stock_days: 7,
  })

  const addAll = async () => {
    const pending = result.medications.filter((_, i) => !added.has(i))
    for (const m of pending) {
      const med = toMed(m)
      await db.create('medications', { ...med, as_needed: med.schedule === 'prn', times: med.schedule === 'times' ? med.times : [] })
    }
    setAdded(new Set(result.medications.map((_, i) => i)))
    toast.success(`${pending.length} medicamento(s) adicionados. Revise os horários em Medicamentos.`)
  }
  const doctorAlreadySaved = result?.doctor_name && doctors.some((d) => d.name.toLowerCase().trim() === result.doctor_name.toLowerCase().trim())
  const addDoctor = async () => {
    if (doctorAlreadySaved) return toast('Este médico já está cadastrado')
    await db.create('doctors', { name: result.doctor_name, specialty: result.doctor_specialty, crm: result.doctor_crm, phone: '', emergency_phone: '', email: '', address: '', notes: '', is_emergency: false })
    toast.success('Médico cadastrado')
  }

  return (
    <div>
      <div className="grid lg:grid-cols-2 gap-5">
        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-xl font-medium text-brand">Fotografe a receita</h2>
          <p className="text-sm text-faint mt-1 mb-5">
            Análise dupla (foto original + realce de tinta) com decodificador de letra cursiva e siglas médicas.
          </p>
          <UploadZone
            file={file}
            onFile={(f) => { setFile(f); setResult(null); setPrintSaved(false); setRotation(0) }}
            camera
            rotation={rotation}
            onRotate={() => setRotation((r) => (r + 90) % 360)}
            enhancedMode={enhancedMode}
            onToggleEnhanced={() => setEnhancedMode((v) => !v)}
          />
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            <button onClick={run} disabled={busy || !file} className="btn-primary flex-1">
              {busy ? <><Loader2 className="w-4 h-4 animate-spin" />Decifrando receita…</> : <><Sparkles className="w-4 h-4" />Analisar com leitura avançada</>}
            </button>
            {file && file.type.startsWith('image/') && (
              <button type="button" onClick={savePrintToGallery} disabled={savingPrint || printSaved} className="btn-outline">
                <BookmarkPlus className="w-4 h-4" /> {printSaved ? 'Print salvo' : 'Guardar print'}
              </button>
            )}
          </div>
          <Disclaimer />
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-medium text-brand">Resultado</h2>
            <button type="button" onClick={() => setRxOpen(true)} className="btn-outline btn-sm">
              <Printer className="w-3.5 h-3.5" /> Print de receituário
            </button>
          </div>
          {!result ? <p className="text-sm text-faint mt-2">{busy ? 'Comparando foto original e versão realçada…' : 'Os medicamentos encontrados aparecem aqui.'}</p> : (
            <div className="mt-4">
              {result.legibility && result.legibility !== 'boa' && (
                <div className="flex gap-2 rounded-2xl bg-warn/10 text-warn text-xs p-3 mb-4"><AlertTriangle className="w-4 h-4 shrink-0" />Legibilidade {result.legibility}. Confira cada nome e dosagem com atenção redobrada.</div>
              )}
              {result.doctor_name && (
                <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-muted">
                  <div className="min-w-0"><div className="label">Médico</div><div className="text-sm font-medium truncate">{result.doctor_name}</div>
                    <div className="text-xs text-faint">{[result.doctor_specialty, result.doctor_crm && `CRM ${result.doctor_crm}`, result.date].filter(Boolean).join(' · ')}</div></div>
                  <button onClick={addDoctor} disabled={doctorAlreadySaved} className="btn-outline btn-sm shrink-0">
                    <UserPlus className="w-3.5 h-3.5" />{doctorAlreadySaved ? 'Já cadastrado' : 'Cadastrar'}
                  </button>
                </div>
              )}
              {result.medications?.length ? (
                <>
                  <ul className="mt-4 space-y-3">
                    {result.medications.map((m, i) => {
                      const conf = CONFIDENCE[m.confidence] || CONFIDENCE.alta
                      const dictMatches = m.confidence !== 'alta'
                        ? suggestMedicationMatches(m.name || m.raw_text || '', 3).map((d) => `${d.name}${d.dosages[0] ? ` ${d.dosages[0]}` : ''}`)
                        : []
                      const altList = [...new Set([...(m.alternatives || []), ...dictMatches])].filter((alt) => alt && alt.toLowerCase() !== (m.name || '').toLowerCase()).slice(0, 4)
                      return (
                        <li key={i} className={`p-4 rounded-2xl border ${m.confidence === 'baixa' ? 'border-danger/40 bg-danger/[0.03]' : 'border-line'}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium">{m.name || 'Medicamento sem nome legível'}</span>
                                {m.confidence && <span className={`chip ${conf.cls}`}>{conf.label}</span>}
                              </div>
                              {m.raw_text && (
                                <div className="text-[11px] text-faint mt-1 italic">Escrito na receita: “{m.raw_text}”</div>
                              )}
                              <div className="text-xs text-faint mt-1">
                                {[m.dosage, m.as_needed ? 'se necessário' : m.frequency_hours ? `a cada ${m.frequency_hours}h` : '', m.times?.length ? m.times.join(' · ') : '', m.duration_days ? `${m.duration_days} dias` : 'uso contínuo'].filter(Boolean).join(' · ')}
                              </div>
                              {m.instructions && <div className="text-xs text-sub mt-1.5">{m.instructions}</div>}
                              {altList.length > 0 && !added.has(i) && (
                                <div className="mt-2.5 pt-2 border-t border-line">
                                  <span className="text-[11px] text-faint block mb-1">Possíveis nomes se a letra estiver confusa (toque para trocar):</span>
                                  <div className="flex flex-wrap gap-1">
                                    {altList.map((alt) => (
                                      <button key={alt} type="button" onClick={() => swapMedicationName(i, alt)}
                                        className="px-2.5 py-0.5 rounded-full text-xs border border-line bg-bg text-brand hover:bg-muted">
                                        {alt}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                            {added.has(i) ? <span className="chip border-ok/30 text-ok bg-ok/10 shrink-0">adicionado</span>
                              : <button onClick={() => setDraft({ i, med: toMed(m) })} className="btn-outline btn-sm shrink-0"><Eye className="w-3.5 h-3.5" />Revisar</button>}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                  {added.size < result.medications.length && <button onClick={addAll} className="btn-primary w-full mt-4"><CheckCheck className="w-4 h-4" />Adicionar todos</button>}
                </>
              ) : <p className="text-sm text-faint mt-4">Nenhum medicamento identificado. Tente girar/realçar a foto ou usar o decifrador manual abaixo.</p>}
              {result.notes && <p className="text-xs text-sub mt-4">{result.notes}</p>}
            </div>
          )}
        </section>
      </div>

      <OfflineHandwritingDecoder onPickMed={(m) => setDraft({ i: -1, med: toMed(m) })} />

      <MedicationForm open={!!draft} onClose={() => setDraft(null)} initial={draft?.med}
        onSaved={() => { if (draft?.i >= 0) setAdded((s) => new Set([...s, draft.i])) }} />
      <PrescriptionModal open={rxOpen} onClose={() => setRxOpen(false)} />
    </div>
  )
}

// ---------- Record ----------
function RecordPanel() {
  const [file, setFile] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const run = async () => {
    if (!file && !text.trim()) return toast.error('Envie um arquivo ou cole o texto')
    setBusy(true); setResult(null)
    try { setResult(await analyzeRecord(file, text)) }
    catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl font-medium text-brand">Exame, laudo ou prontuário</h2>
        <p className="text-sm text-faint mt-1 mb-5">Receba um resumo em linguagem simples.</p>
        <UploadZone file={file} onFile={(f) => { setFile(f); setResult(null) }} camera />
        <textarea className="field mt-4" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ou cole aqui o texto do laudo…" />
        <button onClick={run} disabled={busy} className="btn-primary w-full mt-4">{busy ? <><Loader2 className="w-4 h-4 animate-spin" />Resumindo…</> : <><Sparkles className="w-4 h-4" />Resumir</>}</button>
        <Disclaimer />
      </section>
      <section className="card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-medium text-brand">Resumo</h2>
          {result?.summary && ttsSupported && <button onClick={() => speak(result.summary)} className="btn-ghost btn-sm"><Volume2 className="w-4 h-4" />Ouvir</button>}
        </div>
        {!result ? <p className="text-sm text-faint mt-2">O resumo aparece aqui.</p> : (
          <div>
            {result.summary && <p className="mt-4 text-sm leading-relaxed">{result.summary}</p>}
            <ListBlock title="Diagnósticos" items={result.diagnoses} />
            <ListBlock title="Medicamentos citados" items={result.medications} />
            <ListBlock title="Alergias" items={result.allergies} tone="danger" />
            <ListBlock title="Achados principais" items={result.key_findings} />
            <ListBlock title="Recomendações" items={result.recommendations} />
            <ListBlock title="Próximos passos" items={result.follow_up} />
          </div>
        )}
      </section>
    </div>
  )
}

// ---------- Interactions ----------
function InteractionsPanel() {
  const { items: meds } = useCollection('medications')
  const [selected, setSelected] = useState(null)
  const [extra, setExtra] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const active = meds.filter((m) => m.active)
  const chosen = selected ?? active.map((m) => m.id)

  const run = async () => {
    const names = [...meds.filter((m) => chosen.includes(m.id)).map((m) => `${m.name}${m.dosage ? ` (${m.dosage})` : ''}`), ...extra.split(',').map((s) => s.trim()).filter(Boolean)]
    if (names.length < 1) return toast.error('Selecione ao menos um medicamento')
    setBusy(true); setResult(null)
    try { setResult(await checkInteractions(names, await getProfile())) }
    catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }
  const toggle = (id) => setSelected(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl font-medium text-brand">Checar interações</h2>
        <p className="text-sm text-faint mt-1 mb-5">Usa seus medicamentos, alergias e condições do perfil.</p>
        {active.length === 0 ? <p className="text-sm text-faint">Nenhum medicamento em uso. Digite nomes abaixo.</p> : (
          <div className="flex flex-wrap gap-2">
            {active.map((m) => (
              <button key={m.id} onClick={() => toggle(m.id)} className={`px-3 py-1.5 rounded-full text-sm border ${chosen.includes(m.id) ? 'bg-brand text-on-brand border-brand' : 'border-line text-sub'}`}>{m.name}</button>
            ))}
          </div>
        )}
        <input className="field mt-4" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Outros (separe por vírgula): dipirona, chá de camomila…" />
        <button onClick={run} disabled={busy} className="btn-primary w-full mt-4">{busy ? <><Loader2 className="w-4 h-4 animate-spin" />Analisando…</> : <><ShieldAlert className="w-4 h-4" />Verificar</>}</button>
      </section>
      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl font-medium text-brand">Análise</h2>
        {!result ? <p className="text-sm text-faint mt-2">O resultado aparece aqui.</p> : (
          <div className="mt-4">
            {result.interactions?.length ? (
              <ul className="space-y-3">
                {result.interactions.map((it, i) => (
                  <li key={i} className={`p-4 rounded-2xl border ${it.severity === 'grave' ? 'border-danger/40 bg-danger/5' : 'border-line'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{it.drugs.join(' + ')}</span>
                      <span className={`chip ${SEVERITY[it.severity]?.cls}`}>{it.severity}</span>
                    </div>
                    <p className="text-sm text-sub mt-2">{it.description}</p>
                    {it.recommendation && <p className="text-xs text-faint mt-2">→ {it.recommendation}</p>}
                  </li>
                ))}
              </ul>
            ) : <div className="rounded-2xl bg-ok/10 text-ok text-sm p-4">Nenhuma interação relevante identificada entre os itens.</div>}
            <ListBlock title="Contraindicações gerais" items={result.general_contraindications} />
            <ListBlock title="Alimentos e álcool" items={result.food_and_alcohol} />
            {result.disclaimer && <p className="text-xs text-faint mt-5">⚠︎ {result.disclaimer}</p>}
          </div>
        )}
      </section>
    </div>
  )
}

// ---------- Chat ----------
const SUGGESTIONS = ['Posso tomar meus remédios com café?', 'Esqueci uma dose, o que faço?', 'Quais efeitos colaterais devo observar?', 'Posso beber álcool com meus medicamentos?']

function ChatPanel() {
  const { items: meds } = useCollection('medications')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [voiceOut, setVoiceOut] = useState(false)
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [messages, busy])
  useEffect(() => () => stopSpeaking(), [])

  const ask = async (text) => {
    const t = text.trim()
    if (!t || busy) return
    const history = [...messages, { role: 'user', content: t }]
    setMessages(history); setInput(''); setBusy(true)
    try {
      const reply = await chat(history, { meds: meds.filter((m) => m.active), profile: await getProfile() })
      setMessages([...history, { role: 'assistant', content: reply }])
      if (voiceOut) speak(reply)
    } catch (e) {
      toast.error(e.message)
      setMessages(messages)
      setInput(t)
    } finally { setBusy(false) }
  }
  const { listening, interim, start, stop, supported } = useDictation({ onFinal: (t) => ask(t) })

  return (
    <section className="card p-5 sm:p-6 flex flex-col min-h-[60vh]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-medium text-brand">Assistente</h2>
          <p className="text-xs text-faint">Conhece seus medicamentos em uso. Fale ou digite.</p>
        </div>
        <div className="flex gap-1">
          {ttsSupported && <button onClick={() => { setVoiceOut(!voiceOut); stopSpeaking() }} className="btn-ghost btn-sm" aria-pressed={voiceOut} title="Ler respostas em voz alta">{voiceOut ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}</button>}
          {messages.length > 0 && <button onClick={() => setMessages([])} className="btn-ghost btn-sm" title="Nova conversa"><RefreshCw className="w-4 h-4" /></button>}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto my-5 space-y-3" aria-live="polite">
        {messages.length === 0 && (
          <div className="grid sm:grid-cols-2 gap-2">
            {SUGGESTIONS.map((s) => <button key={s} onClick={() => ask(s)} className="text-left p-4 rounded-2xl border border-line text-sm text-sub hover:bg-muted">{s}</button>)}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm whitespace-pre-line ${m.role === 'user' ? 'bg-brand text-on-brand rounded-br-lg' : 'bg-muted rounded-bl-lg'}`}>
              {m.content}
              {m.role === 'assistant' && ttsSupported && <button onClick={() => speak(m.content)} className="block mt-2 text-xs text-faint hover:text-brand" aria-label="Ouvir resposta"><Volume2 className="w-3.5 h-3.5 inline" /> ouvir</button>}
            </div>
          </div>
        ))}
        {busy && <div className="flex"><div className="bg-muted rounded-3xl px-4 py-3"><Loader2 className="w-4 h-4 animate-spin text-brand" /></div></div>}
        {listening && <div className="text-sm text-faint italic">{interim || 'Ouvindo…'}</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(input) }} className="flex gap-2">
        {supported && <button type="button" onClick={listening ? stop : start} className={`btn shrink-0 w-11 px-0 ${listening ? 'bg-accent text-white pulse-dot' : 'btn-outline'}`} aria-label={listening ? 'Parar' : 'Falar'}>{listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}</button>}
        <input className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Pergunte sobre seus remédios…" aria-label="Mensagem" />
        <button className="btn-primary shrink-0 w-11 px-0" disabled={busy || !input.trim()} aria-label="Enviar"><Send className="w-4 h-4" /></button>
      </form>
      <p className="text-[11px] text-faint mt-3">Não use para emergências. Em risco de vida, ligue 192.</p>
    </section>
  )
}

export default function AIClinic() {
  const location = useLocation()
  const incomingFile = location.state?.capturedFile || null
  const [tab, setTab] = useState('rx')
  const [offlineDraft, setOfflineDraft] = useState(null)
  const [offlineFile, setOfflineFile] = useState(incomingFile)
  const [offlineRot, setOfflineRot] = useState(0)
  const [offlineEnh, setOfflineEnh] = useState(true)
  const [offlinePdfText, setOfflinePdfText] = useState('')
  const ready = aiReady()
  const s = getAISettings()

  const pickOfflineFile = async (f) => {
    setOfflineFile(f)
    setOfflineRot(0)
    if (f && (f.type === 'application/pdf' || f.name?.toLowerCase().endsWith('.pdf'))) {
      const extracted = await extractTextFromPdfFile(f).catch(() => '')
      if (extracted) {
        setOfflinePdfText(extracted)
        toast.success('Texto da receita digital extraído do PDF!')
      } else {
        toast('PDF escaneado sem texto selecionável. Use a foto ou digite abaixo.')
      }
    }
  }

  return (
    <div className="fade-up">
      <PageHeader eyebrow="Assistente clínico" title="IA Clínica"
        subtitle="Receitas, exames, interações e dúvidas. Sempre confirme com um profissional."
        actions={ready && <span className="chip border-line text-brand bg-muted !text-xs !normal-case !tracking-normal py-1.5 px-3"><Sparkles className="w-3 h-3" />{PROVIDERS[s.provider].label}</span>} />

      {!ready ? (
        <div className="space-y-5">
          <div className="card p-6 sm:p-8 max-w-2xl">
            <div className="w-12 h-12 rounded-2xl bg-muted text-brand flex items-center justify-center"><KeyRound className="w-6 h-6" /></div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-brand">Ative a IA em 1 minuto</h2>
            <p className="mt-2 text-sm text-sub leading-relaxed">
              Cole uma chave de API do Claude (Anthropic) ou do Gemini (Google). Ela fica guardada só neste aparelho e é enviada
              apenas para o provedor escolhido. O Gemini tem uma cota gratuita para começar.
            </p>
            <div className="flex flex-wrap gap-2 mt-6">
              <Link to="/perfil#ia" className="btn-primary"><Plus className="w-4 h-4" />Configurar chave</Link>
              <Link to="/medicamentos?receituario=1" className="btn-outline"><Printer className="w-4 h-4" />Gerar print de receituário</Link>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <span className="label">Leitura assistida sem chave de IA</span>
            <h2 className="font-display text-xl font-medium text-brand mt-0.5 mb-4">Realce a foto da receita e decifre offline</h2>
            <UploadZone
              file={offlineFile}
              onFile={pickOfflineFile}
              camera
              rotation={offlineRot}
              onRotate={() => setOfflineRot((r) => (r + 90) % 360)}
              enhancedMode={offlineEnh}
              onToggleEnhanced={() => setOfflineEnh((v) => !v)}
            />
          </div>

          <OfflineHandwritingDecoder
            initialText={offlinePdfText}
            onPickMed={(m) => setOfflineDraft({
              name: m.name, dosage: m.dosage, form: m.form || 'comprimido', notes: m.instructions,
              with_food: m.with_food, schedule: m.as_needed ? 'prn' : 'times',
              times: m.times || ['08:00'], frequency_hours: m.frequency_hours || 8, first_time: m.times?.[0] || '08:00',
              start_date: new Date().toISOString().slice(0, 10),
              end_date: m.duration_days > 0 ? new Date(Date.now() + (m.duration_days - 1) * 864e5).toISOString().slice(0, 10) : '',
              prescribed_by: '', active: true, dose_qty: 1, stock_qty: '', low_stock_days: 7,
            })}
          />
          <MedicationForm open={!!offlineDraft} onClose={() => setOfflineDraft(null)} initial={offlineDraft} />
        </div>
      ) : (
        <>
          <div className="flex gap-1 p-1 mb-6 rounded-full bg-surface border border-line w-fit max-w-full overflow-x-auto" role="tablist">
            {TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={`px-4 sm:px-5 h-10 rounded-full text-sm font-medium whitespace-nowrap ${tab === id ? 'bg-brand text-on-brand' : 'text-sub hover:bg-muted'}`}>{label}</button>
            ))}
          </div>
          {tab === 'rx' && <PrescriptionPanel initialFile={incomingFile} />}
          {tab === 'record' && <RecordPanel />}
          {tab === 'inter' && <InteractionsPanel />}
          {tab === 'chat' && <ChatPanel />}
        </>
      )}
    </div>
  )
}
