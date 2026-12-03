import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Phone, Siren, HeartPulse, UserRound, Stethoscope, Copy, Star } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { db, getProfile } from '@/lib/db'
import { formatPhone, telHref } from '@/lib/phone'
import { Modal } from './ui'

const SERVICES = [
  { n: '192', label: 'SAMU', text: 'Emergência médica' },
  { n: '193', label: 'Bombeiros', text: 'Resgate e acidentes' },
  { n: '190', label: 'Polícia', text: 'Segurança' },
  { n: '0800 722 6001', label: 'Disque-Intoxicação (Anvisa)', text: 'Intoxicação por medicamentos' },
]

export const openSOS = () => window.dispatchEvent(new Event('mt:sos'))

export default function SOSButton() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [profile, setProfile] = useState(null)
  const [doctors, setDoctors] = useState([])
  const [meds, setMeds] = useState([])

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener('mt:sos', onOpen)
    return () => window.removeEventListener('mt:sos', onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    getProfile().then(setProfile).catch(() => {})
    db.list('doctors').then(setDoctors).catch(() => {})
    db.list('medications').then(setMeds).catch(() => {})
  }, [open])

  const contacts = (profile?.emergency_contacts || []).filter((c) => c.phone)
  const docsWithPhone = [...doctors]
    .filter((d) => d.phone || d.emergency_phone)
    .sort((a, b) => Number(Boolean(b.is_emergency)) - Number(Boolean(a.is_emergency)) || a.name.localeCompare(b.name, 'pt-BR'))

  const copySummary = async () => {
    const active = meds.filter((m) => m.active)
    const lines = [
      `EMERGÊNCIA MÉDICA — ${user?.name || 'Paciente'}`,
      profile?.blood_type ? `Tipo sanguíneo: ${profile.blood_type}` : '',
      profile?.allergies ? `⚠ Alergias: ${profile.allergies}` : '',
      profile?.conditions ? `Condições: ${profile.conditions}` : '',
      active.length ? `Em uso: ${active.map((m) => `${m.name}${m.dosage ? ` (${m.dosage})` : ''}`).join(', ')}` : '',
      profile?.sus_card ? `Cartão SUS: ${profile.sus_card}` : '',
      profile?.insurance ? `Convênio: ${profile.insurance}` : '',
    ].filter(Boolean).join('\n')
    try {
      await navigator.clipboard.writeText(lines)
      toast.success('Resumo médico copiado para compartilhar')
    } catch {
      toast.error('Não foi possível copiar')
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="no-print hidden lg:flex fixed z-30 bottom-8 right-8 w-14 h-14 rounded-full bg-danger text-white shadow-lg shadow-danger/30 items-center justify-center font-semibold text-sm hover:scale-105 transition-transform"
        aria-label="SOS — emergência"
      >
        SOS
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Emergência" description="Toque para ligar. Em caso de risco de vida, ligue 192 agora.">
        <a href="tel:192" className="flex items-center gap-4 p-4 rounded-2xl bg-danger text-white hover:opacity-95 transition">
          <Siren className="w-8 h-8 shrink-0" />
          <div className="flex-1">
            <div className="font-display text-2xl font-semibold">Ligar 192</div>
            <div className="text-sm opacity-90">SAMU — atendimento médico de urgência</div>
          </div>
          <Phone className="w-5 h-5 shrink-0 opacity-90" />
        </a>

        {docsWithPhone.length > 0 && (
          <div className="mt-4">
            <div className="label mb-2">Seus médicos</div>
            <ul className="grid gap-2">
              {docsWithPhone.map((d) => {
                const primary = d.emergency_phone || d.phone
                return (
                  <li key={d.id}>
                    <a href={telHref(primary)} className={`flex items-center gap-3 p-3 rounded-2xl border transition hover:bg-muted ${d.is_emergency ? 'border-danger/40 bg-danger/[0.04]' : 'border-line'}`}>
                      {d.is_emergency ? <Star className="w-4 h-4 text-accent fill-accent shrink-0" /> : <Stethoscope className="w-4 h-4 text-brand shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {d.name}{d.specialty ? ` · ${d.specialty}` : ''}
                        </div>
                        <div className="text-xs text-faint tabular-nums">
                          {formatPhone(primary)}{d.emergency_phone && d.phone && d.emergency_phone !== d.phone ? ` · Consultório: ${formatPhone(d.phone)}` : ''}
                        </div>
                      </div>
                      <span className="chip border-brand/30 text-brand bg-muted shrink-0">Ligar</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {contacts.length > 0 && (
          <div className="mt-4">
            <div className="label mb-2">Contatos de emergência</div>
            <ul className="grid gap-2">
              {contacts.map((c, i) => (
                <li key={i}>
                  <a href={telHref(c.phone)} className="flex items-center gap-3 p-3 rounded-2xl border border-line hover:bg-muted">
                    <UserRound className="w-4 h-4 text-brand shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{c.name || 'Contato'}{c.relation ? ` (${c.relation})` : ''}</div>
                      <div className="text-xs text-faint tabular-nums">{formatPhone(c.phone)}</div>
                    </div>
                    <span className="chip border-line text-sub shrink-0">Ligar</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4">
          <div className="label mb-2">Serviços de urgência</div>
          <ul className="grid gap-2">
            {SERVICES.slice(1).map((s) => (
              <li key={s.n}>
                <a href={`tel:${s.n.replace(/\s/g, '')}`} className="flex items-center gap-3 p-3 rounded-2xl border border-line hover:bg-muted">
                  <Phone className="w-4 h-4 text-danger shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">{s.label} · {s.n}</div>
                    <div className="text-xs text-faint">{s.text}</div>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 grid sm:grid-cols-2 gap-2">
          <Link to="/emergencia" onClick={() => setOpen(false)} className="btn-outline">
            <HeartPulse className="w-4 h-4" /> Cartão de emergência
          </Link>
          <button type="button" onClick={copySummary} className="btn-outline">
            <Copy className="w-4 h-4" /> Copiar ficha médica
          </button>
        </div>
      </Modal>
    </>
  )
}
