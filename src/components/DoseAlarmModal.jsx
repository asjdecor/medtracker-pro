import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, BellRing, Check, Clock, MessageCircle, Pill, SkipForward, Volume2 } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { getProfile } from '@/lib/db'
import { logSlot } from '@/lib/doses'
import { whatsappHref } from '@/lib/phone'
import { buildMissedDoseAlertText, clearSnooze, formatLateDuration, getAlarmSettings, playAlarmChime, snoozeSlot } from '@/lib/reminders'
import { speak, stopSpeaking, ttsSupported } from '@/lib/voice'
import { Modal } from './ui'

export default function DoseAlarmModal({ alarm, onClose }) {
  const { user } = useAuth()
  const [contacts, setContacts] = useState([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!alarm) return
    getProfile().then((p) => setContacts((p?.emergency_contacts || []).filter((c) => c.phone))).catch(() => {})
  }, [alarm])

  if (!alarm) return null
  const isMissed = alarm.kind === 'missed'
  const slots = alarm.slots || []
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

  const speakAlert = () => {
    const text = isMissed
      ? `Atenção. Você ainda não tomou ${slots.map((s) => `${s.med.name} das ${s.time}`).join(' e ')}.`
      : `Hora de tomar ${slots.map((s) => `${s.med.name}, ${s.med.dosage || 'uma dose'}`).join(' e ')}.`
    speak(text)
  }

  const primaryContact = contacts[0]
  const waText = buildMissedDoseAlertText({ patientName: user?.name, missedToday: slots })
  const waLink = primaryContact ? whatsappHref(primaryContact.phone, waText) : null

  return (
    <Modal
      open={Boolean(alarm)}
      onClose={() => { stopSpeaking(); onClose() }}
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

      <ul className="space-y-2.5">
        {slots.map((s) => (
          <li key={s.key} className="p-3.5 rounded-2xl border border-line bg-bg flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-surface border border-line flex items-center justify-center text-brand shrink-0">
              <Pill className="w-4 h-4" />
            </div>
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
        ))}
      </ul>

      <div className="mt-5 flex flex-col sm:flex-row gap-2">
        <button type="button" onClick={takeAll} disabled={busy} className="btn-primary flex-1">
          <Check className="w-4 h-4" /> Tomei agora
        </button>
        <button type="button" onClick={snoozeAll} className="btn-outline">
          <Clock className="w-4 h-4" /> Adiar {settings.snoozeMin || 10} min
        </button>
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

