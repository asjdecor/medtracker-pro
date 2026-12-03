import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Stethoscope, Plus, Edit3, Trash2, Phone, Mail, MessageCircle, MapPin, Siren, Star,
  Search, Copy, CalendarPlus, FileText, PhoneCall,
} from 'lucide-react'
import { db, getProfile } from '@/lib/db'
import { useCollection } from '@/lib/hooks'
import { formatPhone, maskPhoneInput, telHref, whatsappHref } from '@/lib/phone'
import { openSOS } from '@/components/SOSButton'
import PrescriptionModal from '@/components/PrescriptionModal'
import { Empty, Field, IconTile, Modal, PageHeader, Skeleton, Toggle } from '@/components/ui'

const EMPTY = {
  name: '', specialty: '', crm: '', phone: '', emergency_phone: '',
  email: '', address: '', notes: '', is_emergency: false,
}
const SPECIALTIES = [
  'Cardiologia', 'Clínica Geral', 'Geriatria', 'Endocrinologia', 'Neurologia',
  'Ortopedia', 'Oftalmologia', 'Psiquiatria', 'Pneumologia', 'Nefrologia',
]

export function DoctorForm({ open, onClose, initial }) {
  const [form, setForm] = useState(EMPTY)
  const [lastOpen, setLastOpen] = useState(false)
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) setForm({ ...EMPTY, ...initial })
  }
  const set = (p) => setForm((f) => ({ ...f, ...p }))
  const editing = Boolean(initial?.id)

  const save = async () => {
    if (!form.name.trim()) return toast.error('Informe o nome')
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        phone: formatPhone(form.phone),
        emergency_phone: formatPhone(form.emergency_phone),
      }
      if (editing) await db.update('doctors', initial.id, { ...initial, ...payload })
      else await db.create('doctors', payload)
      toast.success(editing ? 'Médico atualizado' : 'Médico cadastrado')
      onClose()
    } catch {
      toast.error('Não foi possível salvar')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={editing ? 'Editar médico' : 'Novo médico'}
      footer={<><button className="btn-ghost" onClick={onClose}>Cancelar</button><button className="btn-primary" onClick={save}>Salvar</button></>}
    >
      <div className="grid gap-4">
        <Field label="Nome">
          <input className="field" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Dra. Maria Souza" autoFocus />
        </Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Especialidade">
            <input className="field" list="specialty-suggestions" value={form.specialty} onChange={(e) => set({ specialty: e.target.value })} placeholder="Cardiologia" />
            <datalist id="specialty-suggestions">{SPECIALTIES.map((s) => <option key={s} value={s} />)}</datalist>
          </Field>
          <Field label="CRM">
            <input className="field" value={form.crm} onChange={(e) => set({ crm: e.target.value })} placeholder="12345/SP" />
          </Field>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Telefone principal / WhatsApp">
            <input className="field" type="tel" value={form.phone} onChange={(e) => set({ phone: maskPhoneInput(e.target.value) })} placeholder="(11) 99999-0000" />
          </Field>
          <Field label="Telefone de emergência / plantão" hint="Opcional — aparece em destaque no SOS">
            <input className="field" type="tel" value={form.emergency_phone} onChange={(e) => set({ emergency_phone: maskPhoneInput(e.target.value) })} placeholder="(11) 3333-4444" />
          </Field>
        </div>
        <Field label="E-mail">
          <input className="field" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} placeholder="consultorio@clinica.com.br" />
        </Field>
        <Field label="Endereço do consultório">
          <input className="field" value={form.address} onChange={(e) => set({ address: e.target.value })} placeholder="Av. Paulista, 1000 · Sala 42" />
        </Field>
        <Field label="Observações">
          <textarea className="field" rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Horário de atendimento, secretária, convênios…" />
        </Field>
        <Toggle
          id="doc-emergency"
          checked={form.is_emergency}
          onChange={(v) => set({ is_emergency: v })}
          label="Médico de emergência / prioritário"
          description="Aparece no topo da lista e nos botões rápidos de ligação de emergência (SOS)."
        />
      </div>
    </Modal>
  )
}

export default function Doctors() {
  const { items, loading } = useCollection('doctors')
  const { items: meds } = useCollection('medications')
  const [profile, setProfile] = useState(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [q, setQ] = useState('')
  const [onlyEmergency, setOnlyEmergency] = useState(false)
  const [rxDocId, setRxDocId] = useState(null)

  useEffect(() => { getProfile().then(setProfile).catch(() => {}) }, [])

  const remove = async (d) => {
    if (!window.confirm(`Excluir ${d.name}?`)) return
    await db.remove('doctors', d.id)
    toast.success('Removido')
  }

  const copyPhone = async (phone) => {
    try {
      await navigator.clipboard.writeText(formatPhone(phone))
      toast.success(`Telefone ${formatPhone(phone)} copiado`)
    } catch {
      toast.error('Não foi possível copiar')
    }
  }

  const emergencyDocs = useMemo(
    () => items.filter((d) => d.is_emergency && (d.emergency_phone || d.phone)),
    [items],
  )
  const emergencyContacts = useMemo(
    () => (profile?.emergency_contacts || []).filter((c) => c.phone),
    [profile],
  )

  const filtered = useMemo(() => {
    return [...items]
      .filter((d) => !onlyEmergency || d.is_emergency)
      .filter((d) => {
        if (!q.trim()) return true
        const needle = q.toLowerCase()
        return [d.name, d.specialty, d.crm, d.phone, d.emergency_phone, d.address].some((v) => String(v || '').toLowerCase().includes(needle))
      })
      .sort((a, b) => Number(Boolean(b.is_emergency)) - Number(Boolean(a.is_emergency)) || a.name.localeCompare(b.name, 'pt-BR'))
  }, [items, q, onlyEmergency])

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Sua rede de cuidado"
        title="Médicos e Emergência"
        subtitle="Telefones visíveis para ligar com um toque, contatos prioritários e serviços de urgência."
        actions={
          <>
            <button onClick={openSOS} className="btn bg-danger text-white hover:opacity-90">
              <Siren className="w-4 h-4" /> Ligação SOS
            </button>
            <button onClick={() => { setEditing(null); setOpen(true) }} className="btn-primary">
              <Plus className="w-4 h-4" /> Novo médico
            </button>
          </>
        }
      />

      {/* Quick Emergency Dial Panel */}
      <section className="card p-4 sm:p-5 mb-6 border-danger/30 bg-danger/[0.03]" aria-label="Ligação rápida de emergência">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-danger text-white flex items-center justify-center"><Siren className="w-4 h-4" /></span>
            <div>
              <h2 className="font-display text-base font-semibold text-danger">Ligação rápida de emergência</h2>
              <p className="text-xs text-faint">Toque no número para ligar imediatamente.</p>
            </div>
          </div>
          <Link to="/emergencia" className="text-xs font-medium text-brand hover:underline">Ver cartão de emergência →</Link>
        </div>

        <div className="flex flex-wrap gap-2">
          <a href="tel:192" className="btn bg-danger text-white btn-sm font-semibold">
            <PhoneCall className="w-3.5 h-3.5" /> SAMU · 192
          </a>
          <a href="tel:193" className="btn-outline btn-sm border-danger/30 text-danger hover:bg-danger/10">
            <Phone className="w-3.5 h-3.5" /> Bombeiros · 193
          </a>
          <a href="tel:08007226001" className="btn-outline btn-sm border-danger/30 text-danger hover:bg-danger/10">
            <Phone className="w-3.5 h-3.5" /> Intoxicação · 0800 722 6001
          </a>
          {emergencyDocs.map((d) => {
            const num = d.emergency_phone || d.phone
            return (
              <a key={d.id} href={telHref(num)} className="btn-outline btn-sm border-brand/40 text-brand bg-surface">
                <Star className="w-3.5 h-3.5 text-accent fill-accent" /> {d.name} · {formatPhone(num)}
              </a>
            )
          })}
          {emergencyContacts.map((c, i) => (
            <a key={i} href={telHref(c.phone)} className="btn-outline btn-sm bg-surface">
              <Phone className="w-3.5 h-3.5 text-brand" /> {c.name || 'Contato'}{c.relation ? ` (${c.relation})` : ''} · {formatPhone(c.phone)}
            </a>
          ))}
          <a href="https://www.google.com/maps/search/pronto+socorro+hospital+proximo" target="_blank" rel="noreferrer" className="btn-outline btn-sm bg-surface">
            <MapPin className="w-3.5 h-3.5 text-danger" /> Pronto-socorro próximo
          </a>
          <a href="https://www.google.com/maps/search/farmacia+24h+proxima" target="_blank" rel="noreferrer" className="btn-outline btn-sm bg-surface">
            <MapPin className="w-3.5 h-3.5 text-brand" /> Farmácia 24h próxima
          </a>
        </div>
      </section>

      {items.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
            <input
              className="field pl-11"
              placeholder="Buscar médico, especialidade, CRM ou telefone…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Buscar médico"
            />
          </div>
          <div className="flex gap-1 p-1 rounded-full bg-surface border border-line self-start">
            <button onClick={() => setOnlyEmergency(false)} className={`px-4 h-9 rounded-full text-xs font-medium ${!onlyEmergency ? 'bg-brand text-on-brand' : 'text-sub hover:bg-muted'}`}>
              Todos ({items.length})
            </button>
            <button onClick={() => setOnlyEmergency(true)} className={`px-4 h-9 rounded-full text-xs font-medium ${onlyEmergency ? 'bg-danger text-white' : 'text-sub hover:bg-muted'}`}>
              Emergência ({items.filter((d) => d.is_emergency).length})
            </button>
          </div>
        </div>
      )}

      {loading ? <Skeleton rows={3} className="h-44" /> : items.length === 0 ? (
        <div className="card p-6">
          <Empty
            icon={<Stethoscope className="w-6 h-6" />}
            title="Nenhum médico cadastrado"
            text="Cadastre seus médicos com telefone para ligar com um toque e usar no receituário e emergência."
            action="Cadastrar médico"
            onAction={() => setOpen(true)}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-6">
          <Empty
            icon={<Search className="w-6 h-6" />}
            title="Nenhum médico encontrado"
            text="Tente limpar a busca ou mostrar todos os médicos."
            action="Mostrar todos"
            onAction={() => { setQ(''); setOnlyEmergency(false) }}
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((d) => {
            const prescribed = meds.filter((m) => m.prescribed_by && m.prescribed_by.toLowerCase().includes(d.name.toLowerCase().replace(/^dra?\.?\s*/i, '')))
            const wa = whatsappHref(d.phone)
            const phoneDisplay = formatPhone(d.phone)
            const emergDisplay = formatPhone(d.emergency_phone)
            return (
              <article key={d.id} className={`card p-5 flex flex-col ${d.is_emergency ? 'border-danger/40 ring-1 ring-danger/15' : ''}`}>
                <div className="flex items-start gap-3">
                  <IconTile tone={d.is_emergency ? 'danger' : 'brand'}>
                    <Stethoscope className="w-4 h-4" />
                  </IconTile>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-lg font-medium truncate">{d.name}</h3>
                      {d.is_emergency && (
                        <span className="chip border-danger/30 text-danger bg-danger/10">Emergência</span>
                      )}
                    </div>
                    <p className="text-xs text-faint">{[d.specialty, d.crm && `CRM ${d.crm}`].filter(Boolean).join(' · ') || '—'}</p>
                  </div>
                </div>

                {/* Visible Phone Numbers Block */}
                {(phoneDisplay || emergDisplay) && (
                  <div className="mt-4 space-y-1.5 rounded-2xl bg-bg border border-line p-3">
                    {phoneDisplay && (
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <a href={telHref(d.phone)} className="inline-flex items-center gap-2 font-medium text-brand hover:underline tabular-nums">
                          <Phone className="w-3.5 h-3.5 shrink-0" /> {phoneDisplay}
                        </a>
                        <button type="button" onClick={() => copyPhone(d.phone)} className="p-1.5 rounded-full text-faint hover:bg-muted hover:text-brand" title="Copiar telefone" aria-label={`Copiar telefone de ${d.name}`}>
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    {emergDisplay && (
                      <div className="flex items-center justify-between gap-2 text-xs pt-1 border-t border-line">
                        <a href={telHref(d.emergency_phone)} className="inline-flex items-center gap-1.5 font-semibold text-danger hover:underline tabular-nums">
                          <Siren className="w-3.5 h-3.5 shrink-0" /> Plantão: {emergDisplay}
                        </a>
                        <button type="button" onClick={() => copyPhone(d.emergency_phone)} className="p-1 rounded-full text-faint hover:bg-muted hover:text-danger" title="Copiar plantão" aria-label="Copiar telefone de emergência">
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {d.address && <p className="mt-3 text-xs text-sub flex gap-1.5"><MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />{d.address}</p>}
                {prescribed.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {prescribed.map((m) => (
                      <span key={m.id} className="chip border-line text-sub bg-muted/60 !normal-case !tracking-normal">{m.name}</span>
                    ))}
                  </div>
                )}
                {d.notes && <p className="mt-3 text-xs text-faint border-t border-line pt-3">{d.notes}</p>}

                <div className="mt-auto pt-4 flex flex-wrap gap-1.5">
                  {d.phone && (
                    <a href={telHref(d.phone)} className="btn-primary btn-sm">
                      <Phone className="w-3.5 h-3.5" /> Ligar
                    </a>
                  )}
                  {wa && (
                    <a href={wa} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  )}
                  <Link to={`/agenda?novo=1&doctor_id=${d.id}`} className="btn-outline btn-sm" title="Agendar consulta">
                    <CalendarPlus className="w-3.5 h-3.5" /> Agendar
                  </Link>
                  {prescribed.length > 0 && (
                    <button type="button" onClick={() => setRxDocId(d.id)} className="btn-outline btn-sm" title="Gerar receituário deste médico">
                      <FileText className="w-3.5 h-3.5" /> Receituário
                    </button>
                  )}
                  {d.email && (
                    <a href={`mailto:${d.email}`} className="btn-outline btn-sm px-2.5" aria-label="E-mail">
                      <Mail className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button onClick={() => { setEditing(d); setOpen(true) }} className="btn-outline btn-sm px-2.5" aria-label="Editar">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => remove(d)} className="btn-danger btn-sm px-2.5" aria-label="Excluir">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <DoctorForm open={open} onClose={() => setOpen(false)} initial={editing} />
      <PrescriptionModal open={rxDocId !== null} onClose={() => setRxDocId(null)} initialDoctorId={rxDocId || ''} />
    </div>
  )
}
