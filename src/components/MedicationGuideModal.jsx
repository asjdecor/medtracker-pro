import { useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, BadgeCheck, BookOpen, Clock, Loader2, Sparkles, Volume2 } from 'lucide-react'
import { aiReady, chat } from '@/lib/ai'
import { getProfile } from '@/lib/db'
import { findMedicationInfo } from '@/lib/brazilianMedDictionary'
import { speak, ttsSupported } from '@/lib/voice'
import { Modal } from './ui'

export default function MedicationGuideModal({ med, onClose }) {
  const [aiReply, setAiReply] = useState('')
  const [busy, setBusy] = useState(false)

  if (!med) return null
  const info = findMedicationInfo(med.name)

  const askAi = async () => {
    setBusy(true)
    try {
      const profile = await getProfile()
      const reply = await chat(
        [{
          role: 'user',
          content: `Explique em linguagem bem simples para o paciente sobre o medicamento "${med.name}" (${med.dosage || 'dose não informada'}): para que serve, melhor forma de tomar (jejum ou alimento) e principais cuidados ou efeitos colaterais para observar.`,
        }],
        { meds: [med], profile },
      )
      setAiReply(reply)
    } catch (e) {
      toast.error(e.message || 'Não foi possível consultar a IA')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={Boolean(med)}
      onClose={() => { setAiReply(''); onClose() }}
      title={med.name}
      description={[med.dosage, med.form, med.prescribed_by ? `Prescrito por ${med.prescribed_by}` : ''].filter(Boolean).join(' · ') || 'Guia rápido do medicamento'}
    >
      <div className="space-y-4">
        {info?.farmaciaPopular && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-ok/10 text-ok border border-ok/30 px-3 py-1 text-xs font-medium">
            <BadgeCheck className="w-3.5 h-3.5" /> Disponível no Programa Farmácia Popular (SUS)
          </div>
        )}

        {info?.guide ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-bg border border-line p-4">
              <div className="label flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-brand" /> Para que serve</div>
              <p className="text-sm text-ink mt-1.5 leading-relaxed">{info.guide.purpose}</p>
            </div>
            <div className="rounded-2xl bg-bg border border-line p-4">
              <div className="label flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-brand" /> Como tomar</div>
              <p className="text-sm text-ink mt-1.5 leading-relaxed">{info.guide.howToTake}</p>
            </div>
            <div className="rounded-2xl bg-warn/10 border border-warn/25 p-4">
              <div className="label !text-warn flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> O que observar</div>
              <p className="text-sm text-ink mt-1.5 leading-relaxed">{info.guide.watchOut}</p>
            </div>
            {ttsSupported && (
              <button
                type="button"
                onClick={() => speak(`${med.name}. Para que serve: ${info.guide.purpose} Como tomar: ${info.guide.howToTake} Atenção: ${info.guide.watchOut}`)}
                className="btn-outline btn-sm"
              >
                <Volume2 className="w-4 h-4" /> Ouvir orientação
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-bg border border-line p-4 text-sm text-sub">
            Este medicamento não está no guia rápido offline. {aiReady() ? 'Use o botão abaixo para gerar uma explicação simples com a IA.' : 'Configure sua chave de IA em Perfil para gerar uma explicação personalizada.'}
          </div>
        )}

        {aiReady() && (
          <div className="pt-2 border-t border-line">
            {aiReply ? (
              <div className="rounded-2xl bg-muted p-4 text-sm leading-relaxed whitespace-pre-line">
                <div className="label mb-1.5 flex items-center gap-1 text-brand"><Sparkles className="w-3.5 h-3.5" /> Explicação clínica personalizada</div>
                {aiReply}
              </div>
            ) : (
              <button type="button" onClick={askAi} disabled={busy} className="btn-outline w-full">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {info?.guide ? 'Aprofundar orientação com IA' : 'Entender este remédio com IA'}
              </button>
            )}
          </div>
        )}

        <p className="text-[11px] text-faint">
          Informações educativas para apoio ao paciente. Nunca altere a dose sem conversar com seu médico ou farmacêutico.
        </p>
      </div>
    </Modal>
  )
}
