// Client-side high-DPI PNG generator for printable prescription sheets ("Print de Receituário")
// and Emergency Cards. Works 100% offline with zero external dependencies.

import { medTimes } from './schedule.js'
import { formatPhone } from './phone.js'
import { drawQrOnCanvas } from './qrCode.js'

export function buildEmergencyQrPayload({ patientName, profile, medications = [], doctors = [] }) {
  const active = medications.filter((m) => m.active)
  const contacts = (profile?.emergency_contacts || []).filter((c) => c.phone)
  const docs = doctors.filter((d) => d.phone || d.emergency_phone).slice(0, 2)
  return [
    `EMERGENCIA: ${patientName || 'Paciente'}`,
    profile?.birth_date ? `Nasc: ${new Date(profile.birth_date + 'T12:00').toLocaleDateString('pt-BR')}` : '',
    profile?.blood_type ? `Sangue: ${profile.blood_type}` : '',
    profile?.allergies ? `ALERGIAS: ${profile.allergies}` : 'Alergias: Nenhuma informada',
    profile?.conditions ? `Condicoes: ${profile.conditions}` : '',
    active.length ? `Em uso: ${active.map((m) => `${m.name}${m.dosage ? ` ${m.dosage}` : ''}`).join(', ')}` : '',
    contacts.length ? `Avisar: ${contacts.map((c) => `${c.name || 'Contato'} ${formatPhone(c.phone)}`).join('; ')}` : '',
    docs.length ? `Medico: ${docs.map((d) => `${d.name} ${formatPhone(d.emergency_phone || d.phone)}`).join('; ')}` : '',
  ].filter(Boolean).join('\n')
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const lines = []
  let line = words[0]
  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`
    if (ctx.measureText(test).width <= maxWidth) {
      line = test
    } else {
      lines.push(line)
      line = words[i]
    }
  }
  lines.push(line)
  return lines
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function periodForTime(hhmm) {
  const h = Number(String(hhmm).split(':')[0])
  if (h >= 5 && h < 12) return 'Manhã'
  if (h >= 12 && h < 18) return 'Tarde'
  if (h >= 18 && h <= 23) return 'Noite'
  return 'Madrugada'
}

export function groupMedicationsByPeriod(meds) {
  const groups = { Manhã: [], Tarde: [], Noite: [], Madrugada: [], 'Se necessário': [] }
  for (const m of meds) {
    if (m.as_needed) {
      groups['Se necessário'].push({ time: 'S/N', med: m })
      continue
    }
    const times = medTimes(m)
    for (const t of times) {
      groups[periodForTime(t)].push({ time: t, med: m })
    }
  }
  for (const k of Object.keys(groups)) {
    groups[k].sort((a, b) => a.time.localeCompare(b.time))
  }
  return groups
}

export async function renderPrescriptionPng({
  patientName,
  profile,
  medications = [],
  doctors = [],
  selectedDoctor = null,
  customNotes = '',
  title = 'Receituário e Posologia',
}) {
  const W = 1200
  const PAD = 64
  const INNER = W - PAD * 2

  // Measure pass using a scratch canvas
  const scratch = document.createElement('canvas')
  scratch.width = W
  scratch.height = 400
  const sctx = scratch.getContext('2d')

  const medBlocks = medications.map((m) => {
    const times = m.as_needed ? ['Se necessário'] : medTimes(m)
    const meta = [
      m.dosage || '',
      m.form || '',
      times.length ? `Horários: ${times.join(' · ')}` : '',
      m.with_food ? 'Tomar com alimento' : '',
      m.end_date ? `Até ${new Date(m.end_date + 'T12:00').toLocaleDateString('pt-BR')}` : 'Uso contínuo',
    ].filter(Boolean).join('  •  ')
    sctx.font = '500 21px Inter, system-ui, sans-serif'
    const metaLines = wrapText(sctx, meta, INNER - 56)
    sctx.font = '400 20px Inter, system-ui, sans-serif'
    const noteLines = m.notes ? wrapText(sctx, `Obs.: ${m.notes}`, INNER - 56) : []
    const docLine = m.prescribed_by ? 1 : 0
    const height = 44 + metaLines.length * 28 + noteLines.length * 26 + docLine * 26 + 34
    return { m, metaLines, noteLines, height }
  })

  const noteExtraLines = customNotes
    ? (() => { sctx.font = '400 21px Inter, system-ui, sans-serif'; return wrapText(sctx, customNotes, INNER - 48) })()
    : []

  const headerH = 190
  const patientH = profile?.allergies ? 168 : 124
  const doctorH = selectedDoctor ? 108 : 0
  const medsTotalH = medBlocks.length ? medBlocks.reduce((acc, b) => acc + b.height + 16, 0) : 110
  const scheduleGroups = groupMedicationsByPeriod(medications)
  const activePeriodCount = Object.values(scheduleGroups).filter((arr) => arr.length > 0).length
  const scheduleH = activePeriodCount ? 70 + activePeriodCount * 42 + 24 : 0
  const notesH = noteExtraLines.length ? 70 + noteExtraLines.length * 28 + 20 : 0
  const footerH = 155
  const H = Math.max(1050, headerH + patientH + doctorH + 64 + medsTotalH + scheduleH + notesH + footerH + 40)

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Background
  ctx.fillStyle = '#F8F9F5'
  ctx.fillRect(0, 0, W, H)

  // Top forest green banner
  ctx.fillStyle = '#1A4331'
  ctx.fillRect(0, 0, W, headerH)

  // Subtle decorative pill circle
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.beginPath()
  ctx.arc(W - 90, 95, 110, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#CFE8DA'
  ctx.font = '600 17px Inter, system-ui, sans-serif'
  ctx.fillText('MEDTRACKER PRO  •  GESTÃO CLÍNICA', PAD, 56)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '600 42px Georgia, serif'
  ctx.fillText(title, PAD, 108)

  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.font = '400 20px Inter, system-ui, sans-serif'
  const todayStr = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
  ctx.fillText(`Emitido em ${todayStr}`, PAD, 148)

  let y = headerH + 28

  // Patient Box
  roundRect(ctx, PAD, y, INNER, patientH, 22)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.strokeStyle = '#DCE0D6'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#6B7771'
  ctx.font = '600 15px Inter, system-ui, sans-serif'
  ctx.fillText('PACIENTE', PAD + 26, y + 34)

  ctx.fillStyle = '#1B2521'
  ctx.font = '600 28px Georgia, serif'
  const birth = profile?.birth_date ? ` · nasc. ${new Date(profile.birth_date + 'T12:00').toLocaleDateString('pt-BR')}` : ''
  const blood = profile?.blood_type ? ` · Tipo ${profile.blood_type}` : ''
  ctx.fillText(`${patientName || 'Paciente'}${birth}${blood}`, PAD + 26, y + 70)

  ctx.fillStyle = '#4A5550'
  ctx.font = '400 19px Inter, system-ui, sans-serif'
  const extraPatient = [
    profile?.conditions ? `Condições: ${profile.conditions}` : '',
    profile?.sus_card ? `SUS: ${profile.sus_card}` : '',
    profile?.insurance ? `Convênio: ${profile.insurance}` : '',
  ].filter(Boolean).join('   |   ')
  ctx.fillText(extraPatient || 'Ficha de acompanhamento de uso contínuo', PAD + 26, y + 102)

  if (profile?.allergies) {
    roundRect(ctx, PAD + 24, y + 116, INNER - 48, 38, 10)
    ctx.fillStyle = '#FDECEC'
    ctx.fill()
    ctx.fillStyle = '#B91C1C'
    ctx.font = '700 18px Inter, system-ui, sans-serif'
    ctx.fillText(`⚠ ALERGIAS: ${profile.allergies}`, PAD + 38, y + 141)
  }

  y += patientH + 20

  // Selected doctor box
  if (selectedDoctor) {
    roundRect(ctx, PAD, y, INNER, 92, 20)
    ctx.fillStyle = '#F0EFE7'
    ctx.fill()
    ctx.fillStyle = '#6B7771'
    ctx.font = '600 14px Inter, system-ui, sans-serif'
    ctx.fillText('MÉDICO PRESCRITOR', PAD + 24, y + 28)
    ctx.fillStyle = '#1A4331'
    ctx.font = '600 24px Georgia, serif'
    ctx.fillText(selectedDoctor.name || '', PAD + 24, y + 58)
    ctx.fillStyle = '#4A5550'
    ctx.font = '400 18px Inter, system-ui, sans-serif'
    const docDetails = [
      selectedDoctor.specialty,
      selectedDoctor.crm ? `CRM ${selectedDoctor.crm}` : '',
      selectedDoctor.phone ? `Tel: ${formatPhone(selectedDoctor.phone)}` : '',
    ].filter(Boolean).join('  ·  ')
    ctx.fillText(docDetails, PAD + 24, y + 82)
    y += 108
  }

  // Medications Section Title
  ctx.fillStyle = '#1A4331'
  ctx.font = '600 24px Georgia, serif'
  ctx.fillText(`Medicamentos Prescritos (${medications.length})`, PAD, y + 28)
  y += 48

  if (!medBlocks.length) {
    roundRect(ctx, PAD, y, INNER, 86, 20)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#DCE0D6'
    ctx.stroke()
    ctx.fillStyle = '#6B7771'
    ctx.font = '400 20px Inter, system-ui, sans-serif'
    ctx.fillText('Nenhum medicamento ativo selecionado para este receituário.', PAD + 26, y + 50)
    y += 106
  } else {
    medBlocks.forEach((b, idx) => {
      roundRect(ctx, PAD, y, INNER, b.height, 20)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.strokeStyle = '#DCE0D6'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // Number badge
      roundRect(ctx, PAD + 20, y + 18, 34, 34, 17)
      ctx.fillStyle = '#1A4331'
      ctx.fill()
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '700 17px Inter, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(String(idx + 1), PAD + 37, y + 41)
      ctx.textAlign = 'left'

      // Med Name
      ctx.fillStyle = '#1B2521'
      ctx.font = '600 25px Georgia, serif'
      ctx.fillText(b.m.name, PAD + 68, y + 43)

      let my = y + 74
      ctx.fillStyle = '#4A5550'
      ctx.font = '500 20px Inter, system-ui, sans-serif'
      for (const line of b.metaLines) {
        ctx.fillText(line, PAD + 26, my)
        my += 28
      }
      if (b.m.prescribed_by) {
        ctx.fillStyle = '#6B7771'
        ctx.font = '400 18px Inter, system-ui, sans-serif'
        ctx.fillText(`Prescrito por: ${b.m.prescribed_by}`, PAD + 26, my)
        my += 26
      }
      if (b.noteLines.length) {
        ctx.fillStyle = '#C85A32'
        ctx.font = '500 19px Inter, system-ui, sans-serif'
        for (const line of b.noteLines) {
          ctx.fillText(line, PAD + 26, my)
          my += 26
        }
      }
      y += b.height + 16
    })
  }

  // Schedule Grid summary (Manhã / Tarde / Noite)
  if (activePeriodCount > 0) {
    y += 12
    roundRect(ctx, PAD, y, INNER, scheduleH - 12, 20)
    ctx.fillStyle = '#F0EFE7'
    ctx.fill()

    ctx.fillStyle = '#1A4331'
    ctx.font = '600 20px Georgia, serif'
    ctx.fillText('Quadro Resumo de Horários Diários', PAD + 26, y + 36)

    let sy = y + 72
    for (const [period, entries] of Object.entries(scheduleGroups)) {
      if (!entries.length) continue
      ctx.fillStyle = '#1A4331'
      ctx.font = '700 18px Inter, system-ui, sans-serif'
      ctx.fillText(`${period}:`, PAD + 26, sy)

      ctx.fillStyle = '#1B2521'
      ctx.font = '400 18px Inter, system-ui, sans-serif'
      const summary = entries.map((e) => `${e.time} ${e.med.name}`).join('  |  ')
      const clipped = summary.length > 90 ? `${summary.slice(0, 87)}…` : summary
      ctx.fillText(clipped, PAD + 175, sy)
      sy += 40
    }
    y += scheduleH + 8
  }

  // Custom observations
  if (noteExtraLines.length) {
    roundRect(ctx, PAD, y, INNER, notesH - 10, 20)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#DCE0D6'
    ctx.stroke()
    ctx.fillStyle = '#6B7771'
    ctx.font = '600 15px Inter, system-ui, sans-serif'
    ctx.fillText('OBSERVAÇÕES COMPLEMENTARES', PAD + 24, y + 32)
    ctx.fillStyle = '#1B2521'
    ctx.font = '400 20px Inter, system-ui, sans-serif'
    let ny = y + 64
    for (const l of noteExtraLines) {
      ctx.fillText(l, PAD + 24, ny)
      ny += 28
    }
    y += notesH + 10
  }

  // Footer with Emergency contacts + Signature line
  const fy = H - footerH + 16
  ctx.strokeStyle = '#DCE0D6'
  ctx.beginPath()
  ctx.moveTo(PAD, fy)
  ctx.lineTo(W - PAD, fy)
  ctx.stroke()

  const emergencyDocs = doctors.filter((d) => d.phone).slice(0, 2)
  const emergencyText = emergencyDocs.length
    ? `Médicos: ${emergencyDocs.map((d) => `${d.name} (${formatPhone(d.phone)})`).join('  ·  ')}`
    : 'Emergência médica: SAMU 192  ·  Disque-Intoxicação: 0800 722 6001'

  ctx.fillStyle = '#4A5550'
  ctx.font = '500 18px Inter, system-ui, sans-serif'
  ctx.fillText(emergencyText, PAD, fy + 36)

  ctx.fillStyle = '#6B7771'
  ctx.font = '400 16px Inter, system-ui, sans-serif'
  ctx.fillText('Gerado pelo MedTracker Pro. Este documento auxilia a organização do paciente e não substitui prescrição médica oficial.', PAD, fy + 70)

  // Signature line on bottom right
  ctx.strokeStyle = '#9BA59F'
  ctx.beginPath()
  ctx.moveTo(W - PAD - 340, fy + 105)
  ctx.lineTo(W - PAD, fy + 105)
  ctx.stroke()
  ctx.fillStyle = '#6B7771'
  ctx.font = '400 14px Inter, system-ui, sans-serif'
  ctx.fillText('Assinatura / Carimbo (quando aplicável)', W - PAD - 305, fy + 125)

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

export async function renderEmergencyCardPng({ patientName, profile, medications = [], doctors = [] }) {
  const W = 1080
  const PAD = 56
  const INNER = W - PAD * 2
  const activeMeds = medications.filter((m) => m.active)
  const emergContacts = (profile?.emergency_contacts || []).filter((c) => c.phone)
  const emergDocs = doctors.filter((d) => d.phone).sort((a, b) => Number(Boolean(b.is_emergency)) - Number(Boolean(a.is_emergency))).slice(0, 3)

  const H = 980 + activeMeds.length * 36 + emergContacts.length * 46 + emergDocs.length * 46
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = Math.max(1150, H)
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#F8F9F5'
  ctx.fillRect(0, 0, W, canvas.height)

  // Red Emergency Header
  ctx.fillStyle = '#C83232'
  ctx.fillRect(0, 0, W, 200)
  ctx.fillStyle = 'rgba(255,255,255,0.88)'
  ctx.font = '700 18px Inter, system-ui, sans-serif'
  ctx.fillText('INFORMAÇÕES MÉDICAS DE EMERGÊNCIA', PAD, 62)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 44px Georgia, serif'
  ctx.fillText(patientName || 'Paciente', PAD, 118)

  if (profile?.birth_date) {
    ctx.font = '400 22px Inter, system-ui, sans-serif'
    ctx.fillText(`Nascimento: ${new Date(profile.birth_date + 'T12:00').toLocaleDateString('pt-BR')}`, PAD, 160)
  }

  // Offline QR Code in top-right area
  const qrPayload = buildEmergencyQrPayload({ patientName, profile, medications, doctors })
  roundRect(ctx, W - PAD - 170, 224, 170, 196, 16)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.strokeStyle = '#DCE0D6'
  ctx.lineWidth = 1.5
  ctx.stroke()
  drawQrOnCanvas(ctx, qrPayload, W - PAD - 160, 232, 150)
  ctx.fillStyle = '#6B7771'
  ctx.font = '600 12px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('QR OFFLINE SOCORRO', W - PAD - 85, 408)
  ctx.textAlign = 'left'

  let y = 236

  if (profile?.blood_type) {
    roundRect(ctx, PAD, y, 220, 94, 20)
    ctx.fillStyle = '#FDECEC'
    ctx.fill()
    ctx.fillStyle = '#C83232'
    ctx.font = '700 48px Georgia, serif'
    ctx.fillText(profile.blood_type, PAD + 24, y + 60)
    ctx.fillStyle = '#6B7771'
    ctx.font = '600 15px Inter, system-ui, sans-serif'
    ctx.fillText('TIPO SANGUÍNEO', PAD + 24, y + 82)
    y += 116
  }

  const drawRow = (label, value, danger = false) => {
    if (!value) return
    ctx.fillStyle = danger ? '#C83232' : '#6B7771'
    ctx.font = '700 16px Inter, system-ui, sans-serif'
    ctx.fillText(label.toUpperCase(), PAD, y)
    ctx.fillStyle = danger ? '#B91C1C' : '#1B2521'
    ctx.font = danger ? '700 26px Inter, system-ui, sans-serif' : '500 23px Inter, system-ui, sans-serif'
    y += 32
    const lines = wrapText(ctx, value, INNER)
    for (const l of lines) {
      ctx.fillText(l, PAD, y)
      y += 30
    }
    y += 16
  }

  drawRow('⚠ Alergias', profile?.allergies || 'Nenhuma informada', Boolean(profile?.allergies))
  drawRow('Condições de saúde', profile?.conditions)
  drawRow('Cartão SUS / Convênio', [profile?.sus_card && `SUS: ${profile.sus_card}`, profile?.insurance].filter(Boolean).join(' · '))

  if (activeMeds.length) {
    ctx.fillStyle = '#1A4331'
    ctx.font = '700 17px Inter, system-ui, sans-serif'
    ctx.fillText('MEDICAMENTOS EM USO', PAD, y)
    y += 32
    ctx.fillStyle = '#1B2521'
    ctx.font = '500 21px Inter, system-ui, sans-serif'
    for (const m of activeMeds) {
      ctx.fillText(`• ${m.name}${m.dosage ? ` — ${m.dosage}` : ''}`, PAD, y)
      y += 34
    }
    y += 18
  }

  if (emergContacts.length) {
    ctx.fillStyle = '#1A4331'
    ctx.font = '700 17px Inter, system-ui, sans-serif'
    ctx.fillText('CONTATOS DE EMERGÊNCIA', PAD, y)
    y += 32
    for (const c of emergContacts) {
      ctx.fillStyle = '#1B2521'
      ctx.font = '600 22px Inter, system-ui, sans-serif'
      ctx.fillText(`📞 ${c.name || 'Contato'}${c.relation ? ` (${c.relation})` : ''}: ${formatPhone(c.phone)}`, PAD, y)
      y += 40
    }
    y += 14
  }

  if (emergDocs.length) {
    ctx.fillStyle = '#1A4331'
    ctx.font = '700 17px Inter, system-ui, sans-serif'
    ctx.fillText('MÉDICOS DE REFERÊNCIA', PAD, y)
    y += 32
    for (const d of emergDocs) {
      ctx.fillStyle = '#1B2521'
      ctx.font = '600 21px Inter, system-ui, sans-serif'
      ctx.fillText(`🩺 ${d.name}${d.specialty ? ` (${d.specialty})` : ''}: ${formatPhone(d.phone)}`, PAD, y)
      y += 40
    }
  }

  ctx.fillStyle = '#C83232'
  ctx.font = '700 22px Inter, system-ui, sans-serif'
  ctx.fillText('EMERGÊNCIA MÉDICA: LIGUE 192 (SAMU) · ANVISA: 0800 722 6001', PAD, canvas.height - 44)

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

