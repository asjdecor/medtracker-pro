import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, BellRing, Check, Clock, MessageCircle, Mic, MicOff, Pill, ShieldAlert, SkipForward, Volume2 } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { getProfile } from '@/lib/db'
import { logSlot } from '@/lib/doses'
import { whatsappHref } from '@/lib/phone'
import { safeWindowWarning } from '@/lib/clinicalRules'
import { getMedPhoto } from '@/lib/medPhotos'
import { buildMissedDoseAlertText, clearSnooze, formatLateDuration, getAlarmSettings, playAlarmChime, snoozeSlot } from '@/lib/reminders'
import { speak, stopSpeaking, ttsSupported, useDictation } from '@/lib/voice'
import { Modal } from './ui'

export default function DoseAlarmModal({ alarm, onClose }) {
  const { user } = useAuth()
  const [contacts, setContacts] = useState([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!alarm) return
    getProfile().then((p) => setContacts((p?.emergency_contacts || []).filter((c) => c.phone))).catch(() => {})
  }, [alarm])

  const slots = alarm?.slots || []
  const settings = getAlarmSettings()

  const takeAll = async () => {
    setBusy(true)
    try {
      for (const s of slots) {
        clearSnooze(s.key)
        await logSlot(s, 'taken')
      }
      stopSpeaking()
      toast.success(slots.length === 1 ? `${slots[0].med.name} marcado como tomado` : `${slots.length} doses marcadas como tomadas`)
      onClose()
    } catch {
      toast.error('Não foi possível registrar')
    } finally {
      setBusy(false)
    }
  }

  const snoozeAll = () => {
    const mins = settings.snoozeMin || 10
    for (const s of slots) snoozeSlot(s.key, mins)
    stopSpeaking()
    toast(`Alarme adiado por ${mins} minutos`)
    onClose()
  }

  const skipOne = async (s) => {
    clearSnooze(s.key)
    await logSlot(s, 'skipped')
    toast(`${s.med.name} marcado como pulado`)
    if (slots.length <= 1) onClose()
  }

  const { listening, start, stop, supported } = useDictation({
    onFinal: (spoken) => {
      const t = spoken.toLowerCase()
      if (/tomei|tomado|sim|ok|pronto|confirm/.test(t)) takeAll()
      else if (/adiar|depois|soneca|espera/.test(t)) snoozeAll()
      else if (/pular|nao tomei|não tomei/.test(t) && slots[0]) skipOne(slots[0])
      else toast(`Você disse: “${spoken}”. Diga “tomei” ou “adiar”.`)
    },
  })

  if (!alarm) return null
  const isMissed = alarm.kind === 'missed'

  const speakAlert = () => {
    const text = isMissed
      ? `Atenção. Você ainda não tomou ${slots.map((s) => `${s.med.name} das ${s.time}`).join(' e ')}.`
      : `Hora de tomar ${slots.map((s) => `${s.med.name}, ${s.med.dosage || 'uma dose'}`).join(' e ')}.`
    speak(text)
  }

  const safeWarnings = isMissed ? slots.map((s) => safeWindowWarning(s)).filter(Boolean) : []
  const primaryContact = contacts[0]
  const waText = buildMissedDoseAlertText({ patientName: user?.name, missedToday: slots })
  const waLink = primaryContact ? whatsappHref(primaryContact.phone, waText) : null

  return (
    <Modal
      open={Boolean(alarm)}
      onClose={() => { stop(); stopSpeaking(); onClose() }}
      title={isMissed ? 'Dose ainda não tomada' : 'Hora do remédio'}
      description={isMissed
        ? 'O horário já passou e a dose não foi marcada. Registre agora ou avise seu contato.'
        : 'Alerta offline do MedTracker Pro.'}
    >
      <div className={`rounded-2xl p-4 mb-4 flex items-center gap-3 ${isMissed ? 'bg-danger/10 text-danger' : 'bg-muted text-brand'}`}>
        {isMissed ? <AlertTriangle className="w-7 h-7 shrink-0" /> : <BellRing className="w-7 h-7 shrink-0 animate-bounce" />}
        <div className="flex-1 text-sm font-medium">
          {isMissed
            ? `${slots.length} ${slots.length === 1 ? 'dose atrasada sem registro' : 'doses atrasadas sem registro'}`
            : `${slots.length} ${slots.length === 1 ? 'dose programada agora' : 'doses programadas agora'}`}
        </div>
        <button type="button" onClick={() => playAlarmChime(alarm.kind)} className="p-2 rounded-full hover:bg-surface/60" title="Tocar som novamente" aria-label="Tocar som">
          <Volume2 className="w-4 h-4" />
        </button>
      </div>

      {safeWarnings.length > 0 && (
        <div className="rounded-2xl bg-warn/10 border border-warn/30 text-warn p-3.5 mb-4 text-xs flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {safeWarnings.map((w, i) => <p key={i}>{w}</p>)}
          </div>
        </div>
      )}

      <ul className="space-y-2.5">
        {slots.map((s) => {
          const photo = getMedPhoto(user?.id, s.med.id)
          return (
            <li key={s.key} className="p-3.5 rounded-2xl border border-line bg-bg flex items-center gap-3">
              {photo ? (
                <img src={photo} alt="" className="w-12 h-12 rounded-2xl object-cover border border-line shrink-0" />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-surface border border-line flex items-center justify-center text-brand shrink-0">
                  <Pill className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-medium text-ink truncate">{s.med.name}</div>
                <div className="text-xs text-faint">
                  {s.time} · {s.med.dosage || 'dose'}{s.med.with_food ? ' · com alimento' : ''}
                  {s.lateMinutes != null ? ` · atrasada há ${formatLateDuration(s.lateMinutes)}` : ''}
                </div>
              </div>
              <button type="button" onClick={() => skipOne(s)} className="btn-ghost btn-sm px-2.5" title="Pular esta dose" aria-label={`Pular ${s.med.name}`}>
                <SkipForward className="w-4 h-4" />
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-5 flex flex-col sm:flex-row gap-2">
        <button type="button" onClick={takeAll} disabled={busy} className="btn-primary flex-1">
          <Check className="w-4 h-4" /> Tomei agora
        </button>
        <button type="button" onClick={snoozeAll} className="btn-outline">
          <Clock className="w-4 h-4" /> Adiar {settings.snoozeMin || 10} min
        </button>
        {supported && (
          <button
            type="button"
            onClick={listening ? stop : start}
            className={`btn px-3.5 ${listening ? 'bg-accent text-white pulse-dot' : 'btn-outline'}`}
            title="Dizer 'tomei' ou 'adiar'"
            aria-label="Responder por voz"
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        )}
        {ttsSupported && (
          <button type="button" onClick={speakAlert} className="btn-outline px-3.5" aria-label="Ouvir alerta">
            <Volume2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {isMissed && waLink && (
        <a
          href={waLink}
          target="_blank"
          rel="noreferrer"
          className="btn-outline w-full mt-2 border-danger/30 text-danger hover:bg-danger/10"
        >
          <MessageCircle className="w-4 h-4" /> Avisar {primaryContact.name || 'cuidador'} no WhatsApp
        </a>
      )}
    </Modal>
  )
}
