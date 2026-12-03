// Pure clinical safety checks: duplicate active ingredients, timing conflicts,
// safe late-dose window, symptom-to-new-medication correlation, and vital signs thresholds.

import { findMedicationInfo, normMedText } from './brazilianMedDictionary.js'
import { medTimes } from './schedule.js'

const toMin = (hhmm) => {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function findDuplicateIngredients(existingMeds, candidateName, ignoreId = null) {
  const candInfo = findMedicationInfo(candidateName)
  const candNorm = normMedText(candidateName).split(' ')[0]
  if (!candNorm || candNorm.length < 3) return []

  return existingMeds.filter((m) => {
    if (!m.active || (ignoreId && m.id === ignoreId)) return false
    const otherInfo = findMedicationInfo(m.name)
    if (candInfo && otherInfo && candInfo.ingredient === otherInfo.ingredient) return true
    const otherNorm = normMedText(m.name).split(' ')[0]
    return otherNorm.length >= 4 && otherNorm === candNorm
  })
}

export function detectScheduleConflicts(meds) {
  const active = meds.filter((m) => m.active && !m.as_needed)
  const items = active.map((m) => ({
    med: m,
    info: findMedicationInfo(m.name),
    mins: medTimes(m).map(toMin),
  }))

  const warnings = []

  // 1. Diuretics scheduled late (>= 18:00)
  for (const x of items) {
    if (x.info?.spacingGroup === 'diuretic' && x.mins.some((t) => t >= 18 * 60)) {
      warnings.push({
        id: `diuretic-${x.med.id}`,
        severity: 'warn',
        title: `${x.med.name} à noite`,
        text: 'Diuréticos após as 18h aumentam idas ao banheiro de madrugada e risco de queda. Considere adiantar com seu médico.',
      })
    }
    if (x.info?.spacingGroup === 'levothyroxine' && x.med.with_food) {
      warnings.push({
        id: `levo-food-${x.med.id}`,
        severity: 'danger',
        title: `${x.med.name} marcado "com alimento"`,
        text: 'Levotiroxina deve ser tomada em jejum, com água pura, 30–60 min antes do café.',
      })
    }
  }

  // 2. Pairwise spacing checks
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i]
      const b = items[j]
      const ga = a.info?.spacingGroup
      const gb = b.info?.spacingGroup
      if (!ga || !gb) continue

      const pair = new Set([ga, gb])
      const minGap = Math.min(
        ...a.mins.flatMap((ta) => b.mins.map((tb) => {
          const d = Math.abs(ta - tb)
          return Math.min(d, 24 * 60 - d)
        })),
      )

      if (pair.has('levothyroxine') && (pair.has('ppi') || pair.has('calcium') || pair.has('iron'))) {
        const minRequired = pair.has('ppi') ? 60 : 240
        if (minGap < minRequired) {
          warnings.push({
            id: `space-${a.med.id}-${b.med.id}`,
            severity: 'danger',
            title: `Espaçamento necessário: ${a.med.name} e ${b.med.name}`,
            text: pair.has('ppi')
              ? 'Tome Levotiroxina ao acordar e aguarde pelo menos 60 min para Omeprazol/Pantoprazol.'
              : 'Cálcio e Ferro bloqueiam a absorção da Levotiroxina. Separe por pelo menos 4 horas.',
          })
        }
      } else if (pair.has('calcium') && pair.has('iron') && minGap < 120) {
        warnings.push({
          id: `calc-iron-${a.med.id}-${b.med.id}`,
          severity: 'warn',
          title: `Cálcio e Ferro próximos (${a.med.name} / ${b.med.name})`,
          text: 'Cálcio reduz a absorção de Ferro. Separe esses dois horários em pelo menos 2 horas.',
        })
      } else if (pair.has('fluoroquinolone') && (pair.has('calcium') || pair.has('iron')) && minGap < 120) {
        warnings.push({
          id: `fq-min-${a.med.id}-${b.med.id}`,
          severity: 'danger',
          title: `Antibiótico próximo a Cálcio/Ferro`,
          text: `${a.med.name} e ${b.med.name} devem ficar separados por pelo menos 2 horas para o antibiótico fazer efeito.`,
        })
      }
    }
  }

  return warnings
}

export function safeWindowWarning(slot, now = new Date()) {
  if (!slot?.med || slot.med.as_needed) return null
  const times = medTimes(slot.med)
  if (!times.length) return null

  const intervalHours = times.length >= 2 ? 24 / times.length : Number(slot.med.frequency_hours) || 24
  const nextOccurrences = []
  for (let offset = 0; offset <= 1; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    for (const t of times) {
      const [h, m] = t.split(':').map(Number)
      const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m)
      if (dt > now && dt.getTime() !== slot.at.getTime()) nextOccurrences.push(dt)
    }
  }
  nextOccurrences.sort((a, b) => a - b)
  const nextAt = nextOccurrences[0]
  if (!nextAt) return null

  const hoursToNext = (nextAt - now) / 3600000
  const threshold = Math.min(4, intervalHours / 2)
  if (hoursToNext <= threshold) {
    const nextHm = nextAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    return `Atenção: a próxima dose de ${slot.med.name} já é às ${nextHm}. Nunca tome duas doses juntas sem orientação médica ou farmacêutica.`
  }
  return null
}

const KNOWN_REACTIONS = [
  { ingredient: 'enalapril', keywords: ['tosse', 'tontura'] },
  { ingredient: 'captopril', keywords: ['tosse', 'tontura'] },
  { ingredient: 'anlodipino', keywords: ['inchaco', 'edema', 'tornozelo'] },
  { ingredient: 'metformina', keywords: ['nausea', 'enjoo', 'diarreia', 'estomago', 'barriga'] },
  { ingredient: 'sinvastatina', keywords: ['dor muscular', 'musculo', 'caimbra'] },
  { ingredient: 'atorvastatina', keywords: ['dor muscular', 'musculo', 'caimbra'] },
  { ingredient: 'rosuvastatina', keywords: ['dor muscular', 'musculo', 'caimbra'] },
  { ingredient: 'sertralina', keywords: ['nausea', 'enjoo', 'insonia', 'tontura'] },
  { ingredient: 'amitriptilina', keywords: ['boca seca', 'sono', 'tontura', 'prisao'] },
  { ingredient: 'clonazepam', keywords: ['sonolencia', 'tontura', 'queda', 'equilibrio'] },
  { ingredient: 'losartana', keywords: ['tontura'] },
]

export function correlateSymptomsWithMeds(symptoms, meds) {
  const onlySymptoms = symptoms.filter((s) => !s.kind || s.kind === 'symptom')
  const out = []

  for (const s of onlySymptoms) {
    const sDate = new Date(s.created_at)
    const descNorm = normMedText(s.description)

    for (const m of meds) {
      const startStr = m.start_date || m.created_at?.slice(0, 10)
      const info = findMedicationInfo(m.name)
      const daysSinceStart = startStr ? (sDate - new Date(`${startStr}T00:00`)) / 86400000 : null
      const recentStart = daysSinceStart != null && daysSinceStart >= 0 && daysSinceStart <= 14

      const reactionHit = info && KNOWN_REACTIONS.some(
        (r) => r.ingredient === info.ingredient && r.keywords.some((k) => descNorm.includes(k)),
      )

      if (recentStart || reactionHit) {
        out.push({
          symptomId: s.id,
          symptom: s.description,
          date: s.created_at,
          medName: m.name,
          reason: reactionHit && recentStart
            ? `Iniciado há ~${Math.max(1, Math.round(daysSinceStart))} dia(s) e pode ter relação com este sintoma`
            : reactionHit
              ? 'Efeito possível conhecido deste medicamento — vale mencionar na consulta'
              : `Começou ${Math.max(1, Math.round(daysSinceStart))} dia(s) após iniciar ${m.name}`,
        })
        break
      }
    }
  }
  return out
}

export function evaluateVitalsAlert(vital) {
  if (!vital) return { level: 'ok', message: '' }
  const sys = Number(vital.systolic) || 0
  const dia = Number(vital.diastolic) || 0
  const glu = Number(vital.glucose) || 0
  const spo2 = Number(vital.spo2) || 0
  const bpm = Number(vital.bpm) || 0

  if ((sys >= 180 || dia >= 120) || (sys > 0 && sys <= 85)) {
    return {
      level: 'critical',
      message: `Pressão arterial em nível de alerta (${sys}×${dia} mmHg). Se houver dor no peito, falta de ar ou tontura forte, ligue 192 (SAMU) ou para seu médico imediatamente.`,
    }
  }
  if (glu > 0 && glu < 70) {
    return {
      level: 'critical',
      message: `Glicemia baixa (${glu} mg/dL — hipoglicemia). Siga a orientação médica para reposição de glicose e observe sintomas.`,
    }
  }
  if (glu >= 300) {
    return {
      level: 'critical',
      message: `Glicemia muito elevada (${glu} mg/dL). Entre em contato com sua equipe médica.`,
    }
  }
  if (spo2 > 0 && spo2 < 92) {
    return {
      level: 'critical',
      message: `Saturação de oxigênio baixa (${spo2}%). Se houver falta de ar, ligue 192 (SAMU).`,
    }
  }
  if (sys >= 140 || dia >= 90 || (bpm > 0 && (bpm < 50 || bpm > 115))) {
    return {
      level: 'warn',
      message: 'Medição fora da faixa habitual. Repita após 10 min em repouso e leve o histórico ao médico.',
    }
  }
  return { level: 'ok', message: '' }
}
