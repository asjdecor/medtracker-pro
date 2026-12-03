import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
}

const { slotsForDay, stockDays, adherence, medTimes } = await import('../src/lib/schedule.js')
const {
  findDuplicateIngredients,
  detectScheduleConflicts,
  safeWindowWarning,
  correlateSymptomsWithMeds,
  evaluateVitalsAlert,
} = await import('../src/lib/clinicalRules.js')
const { decodePrescriptionLineOffline, suggestMedicationMatches } = await import('../src/lib/brazilianMedDictionary.js')
const { isWithinQuietHours, missedSlots } = await import('../src/lib/reminders.js')
const { generateQrMatrix } = await import('../src/lib/qrCode.js')

describe('schedule.js', () => {
  it('supports days_of_week filtering (Seg/Qua/Sex)', () => {
    const med = { id: 'm1', name: 'Alendronato', active: true, times: ['07:00'], days_of_week: [1, 3, 5] }
    const mon = new Date('2026-04-06T00:00:00') // Monday (1)
    const tue = new Date('2026-04-07T00:00:00') // Tuesday (2)
    assert.equal(slotsForDay([med], mon).length, 1)
    assert.equal(slotsForDay([med], tue).length, 0)
  })

  it('supports alternate_days scheduling', () => {
    const med = {
      id: 'm2',
      name: 'Varfarina',
      active: true,
      times: ['18:00'],
      alternate_days: true,
      start_date: '2026-04-01',
    }
    assert.equal(slotsForDay([med], new Date('2026-04-01T00:00:00')).length, 1)
    assert.equal(slotsForDay([med], new Date('2026-04-02T00:00:00')).length, 0)
    assert.equal(slotsForDay([med], new Date('2026-04-03T00:00:00')).length, 1)
  })

  it('scales stockDays for weekly and alternate-day schedules', () => {
    const onceWeekly = { active: true, times: ['08:00'], dose_qty: 1, stock_qty: 4, days_of_week: [0] }
    assert.equal(stockDays(onceWeekly), 28)

    const alt = { active: true, times: ['08:00'], dose_qty: 1, stock_qty: 10, alternate_days: true }
    assert.equal(stockDays(alt), 20)
  })

  it('computes adherence percentage for due slots', () => {
    const now = new Date('2026-04-10T15:00:00')
    const med = { id: 'm3', name: 'Losartana', active: true, times: ['08:00', '20:00'], created_at: '2026-04-10T00:00:00' }
    const doses = [{ id: 'd1', slot: 'm3|2026-04-10|08:00', status: 'taken' }]
    const res = adherence([med], doses, 1, now)
    assert.equal(res.due, 1)
    assert.equal(res.taken, 1)
    assert.equal(res.pct, 100)
    assert.deepEqual(medTimes(med), ['08:00', '20:00'])
  })
})

describe('clinicalRules.js', () => {
  it('detects duplicate active ingredients across brand and generic', () => {
    const meds = [{ id: '1', name: 'Puran T4 50mcg', active: true }]
    const dups = findDuplicateIngredients(meds, 'Levotiroxina 50mcg')
    assert.equal(dups.length, 1)
    assert.equal(dups[0].id, '1')
  })

  it('flags levothyroxine + omeprazole spacing < 60 min and evening diuretics', () => {
    const meds = [
      { id: '1', name: 'Levotiroxina 50mcg', active: true, times: ['08:00'], with_food: false },
      { id: '2', name: 'Omeprazol 20mg', active: true, times: ['08:15'] },
      { id: '3', name: 'Furosemida 40mg', active: true, times: ['20:00'] },
    ]
    const warnings = detectScheduleConflicts(meds)
    assert.ok(warnings.some((w) => w.id.startsWith('space-')))
    assert.ok(warnings.some((w) => w.id === 'diuretic-3'))
  })

  it('warns when delayed dose is dangerously close to next scheduled dose', () => {
    const slot = {
      med: { id: '1', name: 'Captopril', times: ['08:00', '20:00'] },
      at: new Date('2026-04-10T08:00:00'),
    }
    const now = new Date('2026-04-10T18:30:00')
    const msg = safeWindowWarning(slot, now)
    assert.ok(msg && msg.includes('20:00'))
  })

  it('correlates symptoms with known reactions or recently started meds', () => {
    const meds = [{ id: '1', name: 'Enalapril 10mg', start_date: '2026-01-01' }]
    const symptoms = [{ id: 's1', kind: 'symptom', description: 'Tosse seca persistente', created_at: '2026-04-01T10:00:00Z' }]
    const hits = correlateSymptomsWithMeds(symptoms, meds)
    assert.equal(hits.length, 1)
    assert.equal(hits[0].medName, 'Enalapril 10mg')
  })

  it('classifies critical and warning vitals accurately', () => {
    assert.equal(evaluateVitalsAlert({ systolic: 185, diastolic: 110 }).level, 'critical')
    assert.equal(evaluateVitalsAlert({ glucose: 62 }).level, 'critical')
    assert.equal(evaluateVitalsAlert({ spo2: 89 }).level, 'critical')
    assert.equal(evaluateVitalsAlert({ systolic: 145, diastolic: 92 }).level, 'warn')
    assert.equal(evaluateVitalsAlert({ systolic: 120, diastolic: 80, spo2: 98 }).level, 'ok')
  })
})

describe('brazilianMedDictionary.js', () => {
  it('matches noisy handwriting / brand aliases offline', () => {
    const matches = suggestMedicationMatches('Glifaje 850', 3)
    assert.ok(matches.length > 0)
    assert.equal(matches[0].ingredient, 'metformina')
  })

  it('decodes posology, times, and with_food offline', () => {
    const decoded = decodePrescriptionLineOffline('Losartana 50mg 1cp VO 12/12h apos cafe')
    assert.ok(decoded)
    assert.match(decoded.name, /Losartana/i)
    assert.deepEqual(decoded.times, ['08:00', '20:00'])
    assert.equal(decoded.with_food, true)
  })
})

describe('reminders.js & qrCode.js', () => {
  beforeEach(() => store.clear())

  it('respects overnight quiet hours (22:00 - 07:00)', () => {
    const cfg = { quietEnabled: true, quietStart: '22:00', quietEnd: '07:00' }
    assert.equal(isWithinQuietHours(new Date('2026-04-10T23:30:00'), cfg), true)
    assert.equal(isWithinQuietHours(new Date('2026-04-10T03:15:00'), cfg), true)
    assert.equal(isWithinQuietHours(new Date('2026-04-10T14:00:00'), cfg), false)
  })

  it('detects newly missed doses after grace window', () => {
    const med = { id: 'm1', name: 'Sinvastatina', active: true, times: ['08:00'], created_at: '2026-04-09T00:00:00' }
    const res = missedSlots([med], [], new Date('2026-04-10T09:00:00'), 30)
    assert.equal(res.allMissedToday.length, 1)
    assert.equal(res.newlyMissed.length, 1)
    assert.equal(res.allMissedToday[0].lateMinutes, 60)
  })

  it('generates a valid square QR matrix with corner finder patterns', () => {
    const mat = generateQrMatrix('MEDTRACKER|Maria|O+|Alergia: Dipirona')
    assert.ok(Array.isArray(mat) && mat.length >= 21)
    assert.equal(mat.length, mat[0].length)
    // Top-left finder corner (0,0) is dark (1), outer separator (0,7) is light (0)
    assert.equal(mat[0][0], 1)
    assert.equal(mat[0][7], 0)
  })
})
