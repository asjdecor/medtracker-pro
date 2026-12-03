import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { HeartPulse, Printer, Phone, Edit3, Droplet, AlertTriangle, Pill, Stethoscope, Download, Siren, Loader2, Star, MapPin, QrCode } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { getProfile } from '@/lib/db'
import { useCollection } from '@/lib/hooks'
import { formatPhone, telHref } from '@/lib/phone'
import { buildEmergencyQrPayload, renderEmergencyCardPng } from '@/lib/prescriptionPrint'
import { generateQrMatrix } from '@/lib/qrCode'

const age = (iso) => {
  if (!iso) return null
  const b = new Date(iso + 'T12:00'), n = new Date()
  let a = n.getFullYear() - b.getFullYear()
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--
  return a
}

function Row({ label, value, strong }) {
  if (!value) return null
  return <div className="py-3 border-b border-line last:border-0"><div className="label">{label}</div><div className={`mt-1 ${strong ? 'text-xl font-semibold text-danger' : 'text-lg'}`}>{value}</div></div>
}

export default function Emergency() {
  const { user } = useAuth()
  const [p, setP] = useState(null)
  const [busy, setBusy] = useState(false)
  const { items: meds } = useCollection('medications')
  const { items: doctors } = useCollection('doctors')
  useEffect(() => { getProfile().then((x) => setP(x || {})) }, [])
  const active = meds.filter((m) => m.active)
  const docsWithPhone = [...doctors]
    .filter((d) => d.phone || d.emergency_phone)
    .sort((a, b) => Number(Boolean(b.is_emergency)) - Number(Boolean(a.is_emergency)) || a.name.localeCompare(b.name, 'pt-BR'))

  const qrMatrix = useMemo(() => {
    if (!p) return null
    const payload = buildEmergencyQrPayload({ patientName: user?.name, profile: p, medications: meds, doctors })
    return generateQrMatrix(payload)
  }, [p, user?.name, meds, doctors])

  if (!p) return null
  const empty = !p.blood_type && !p.allergies && !p.conditions && !(p.emergency_contacts || []).length && !docsWithPhone.length

  const downloadPng = async () => {
    setBusy(true)
    try {
      const blob = await renderEmergencyCardPng({ patientName: user?.name, profile: p, medications: meds, doctors })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `cartao-emergencia-${new Date().toISOString().slice(0, 10)}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast.success('Print do cartão de emergência salvo!')
    } catch {
      toast.error('Não foi possível gerar a imagem')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fade-up max-w-2xl mx-auto">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <span className="label">Mostre a quem for socorrer</span>
          <h1 className="font-display text-3xl font-semibold text-brand mt-1">Cartão de emergência</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/perfil#saude" className="btn-outline btn-sm"><Edit3 className="w-4 h-4" />Editar ficha</Link>
          <button onClick={downloadPng} disabled={busy} className="btn-outline btn-sm">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Baixar Print (PNG)
          </button>
          <button onClick={() => window.print()} className="btn-primary btn-sm"><Printer className="w-4 h-4" />Imprimir</button>
        </div>
      </div>

      {/* Quick Emergency Dial Bar */}
      <div className="no-print grid grid-cols-3 gap-2 mb-3">
        <a href="tel:192" className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-danger text-white text-sm font-semibold shadow-sm hover:opacity-95">
          <Siren className="w-4 h-4 shrink-0" /> SAMU 192
        </a>
        <a href="tel:193" className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl border border-danger/30 bg-surface text-danger text-sm font-medium hover:bg-danger/5">
          <Phone className="w-4 h-4 shrink-0" /> Bombeiros 193
        </a>
        <a href="tel:08007226001" className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl border border-line bg-surface text-sub text-xs sm:text-sm font-medium hover:bg-muted">
          <Phone className="w-3.5 h-3.5 shrink-0 text-danger" /> Anvisa 0800
        </a>
      </div>

      <div className="no-print grid grid-cols-2 gap-2 mb-5">
        <a href="https://www.google.com/maps/search/?api=1&query=pronto+socorro+perto+de+mim" target="_blank" rel="noreferrer" className="btn-outline btn-sm">
          <MapPin className="w-3.5 h-3.5 text-danger" /> Pronto-socorro próximo
        </a>
        <a href="https://www.google.com/maps/search/?api=1&query=farmacia+24h+perto+de+mim" target="_blank" rel="noreferrer" className="btn-outline btn-sm">
          <MapPin className="w-3.5 h-3.5 text-brand" /> Farmácia 24h próxima
        </a>
      </div>

      {empty && (
        <div className="no-print rounded-2xl bg-warn/10 text-warn text-sm p-4 mb-5">
          Preencha sua ficha de saúde em Perfil e cadastre seus médicos para completar o cartão.
        </div>
      )}

      <article className="card overflow-hidden">
        <div className="bg-danger text-white p-6 flex items-center gap-4">
          <HeartPulse className="w-10 h-10 shrink-0" />
          <div>
            <div className="text-xs uppercase tracking-widest opacity-90">Informações médicas de emergência</div>
            <div className="font-display text-2xl sm:text-3xl font-semibold">{user?.name}</div>
            {age(p.birth_date) != null && <div className="text-sm opacity-90">{age(p.birth_date)} anos · nasc. {new Date(p.birth_date + 'T12:00').toLocaleDateString('pt-BR')}</div>}
          </div>
        </div>
        <div className="p-6">
          {p.blood_type && <div className="flex items-center gap-3 mb-2"><Droplet className="w-6 h-6 text-danger" /><span className="font-display text-4xl font-semibold text-danger">{p.blood_type}</span><span className="text-sm text-faint">tipo sanguíneo</span></div>}
          <Row label="⚠ Alergias" value={p.allergies || 'Nenhuma informada'} strong={!!p.allergies} />
          <Row label="Condições de saúde" value={p.conditions} />
          {active.length > 0 && (
            <div className="py-3 border-b border-line">
              <div className="label flex items-center gap-1.5"><Pill className="w-3.5 h-3.5" />Medicamentos em uso</div>
              <ul className="mt-2 space-y-1">{active.map((m) => <li key={m.id} className="text-base">{m.name}{m.dosage ? ` — ${m.dosage}` : ''}</li>)}</ul>
            </div>
          )}
          <Row label="Peso / altura" value={[p.weight && `${p.weight} kg`, p.height && `${p.height} cm`].filter(Boolean).join(' · ')} />
          <Row label="Cartão SUS" value={p.sus_card} />
          <Row label="Convênio" value={p.insurance} />
          {p.organ_donor && <Row label="Doação de órgãos" value="Sou doador(a)" />}

          {(p.emergency_contacts || []).filter((c) => c.phone).length > 0 && (
            <div className="pt-4">
              <div className="label">Contatos de emergência (avisar)</div>
              <ul className="mt-2 space-y-2">
                {p.emergency_contacts.filter((c) => c.phone).map((c, i) => (
                  <li key={i}>
                    <a href={telHref(c.phone)} className="flex items-center gap-3 p-3 rounded-2xl bg-muted hover:bg-line/50 transition">
                      <Phone className="w-4 h-4 text-brand shrink-0" />
                      <span className="font-medium">{c.name}</span>
                      {c.relation && <span className="text-faint text-sm">({c.relation})</span>}
                      <span className="ml-auto tabular-nums font-medium">{formatPhone(c.phone)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {docsWithPhone.length > 0 && (
            <div className="pt-4 mt-4 border-t border-line">
              <div className="label flex items-center gap-1.5"><Stethoscope className="w-3.5 h-3.5" /> Médicos de referência</div>
              <ul className="mt-2 space-y-2">
                {docsWithPhone.map((d) => {
                  const num = d.emergency_phone || d.phone
                  return (
                    <li key={d.id}>
                      <a href={telHref(num)} className="flex items-center gap-3 p-3 rounded-2xl bg-muted hover:bg-line/50 transition">
                        {d.is_emergency ? <Star className="w-4 h-4 text-accent fill-accent shrink-0" /> : <Stethoscope className="w-4 h-4 text-brand shrink-0" />}
                        <div className="min-w-0 flex-1">
                          <span className="font-medium">{d.name}</span>
                          {d.specialty && <span className="text-faint text-sm"> · {d.specialty}</span>}
                        </div>
                        <span className="tabular-nums font-medium text-brand shrink-0">{formatPhone(num)}</span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {qrMatrix && (
            <div className="mt-5 pt-4 border-t border-line flex items-center gap-4">
              <div className="p-2 rounded-2xl bg-white border border-line shrink-0">
                <svg
                  viewBox={`0 0 ${qrMatrix.length + 4} ${qrMatrix.length + 4}`}
                  className="w-24 h-24"
                  role="img"
                  aria-label="QR Code offline com ficha médica de emergência"
                >
                  <rect width={qrMatrix.length + 4} height={qrMatrix.length + 4} fill="#fff" />
                  {qrMatrix.map((row, r) =>
                    Array.from(row).map((bit, c) =>
                      bit ? <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width={1} height={1} fill="#111" /> : null,
                    ),
                  )}
                </svg>
              </div>
              <div className="text-xs text-sub space-y-1">
                <div className="font-semibold text-ink flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-brand" /> QR Code Offline para Socorro
                </div>
                <p className="text-faint">
                  Qualquer celular pode apontar a câmera para este código e ler tipo sanguíneo, alergias, medicamentos e contatos — mesmo sem internet.
                </p>
              </div>
            </div>
          )}

          <div className="mt-6 flex items-start gap-2 text-xs text-faint">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Emergência médica: ligue 192 (SAMU) ou 0800 722 6001 (Disque-Intoxicação).
          </div>
        </div>
      </article>
    </div>
  )
}
