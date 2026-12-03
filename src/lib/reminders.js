import { slotsForDay, ymd, medTimes } from './schedule.js'

// Offline-first dose reminders, Web Audio chime, snooze, and missed-dose tracking.
const SENT_KEY = 'mt.notified'
const MISSED_SENT_KEY = 'mt.missedNotified'
const SNOOZE_KEY = 'mt.snoozed'
const ALARM_SETTINGS_KEY = 'mt.alarmSettings'

const readSet = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k) || '[]')) } catch { return new Set() } }
const writeSet = (k, s) => { try { localStorage.setItem(k, JSON.stringify([...s].slice(-300))) } catch { /* ignore */ } }

export function getAlarmSettings() {
  const defaults = {
    soundEnabled: true,
    voiceEnabled: false,
    missedGraceMin: 30,
    snoozeMin: 10,
    quietEnabled: true,
    quietStart: '22:00',
    quietEnd: '07:00',
  }
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(ALARM_SETTINGS_KEY) || '{}') }
  } catch {
    return defaults
  }
}

export function isWithinQuietHours(now = new Date(), settings = getAlarmSettings()) {
  if (!settings.quietEnabled) return false
  const toMin = (s) => {
    const [h, m] = String(s || '00:00').split(':').map(Number)
    return (h || 0) * 60 + (m || 0)
  }
  const cur = now.getHours() * 60 + now.getMinutes()
  const start = toMin(settings.quietStart || '22:00')
  const end = toMin(settings.quietEnd || '07:00')
  if (start === end) return false
  return start > end ? (cur >= start || cur < end) : (cur >= start && cur < end)
}

export function saveAlarmSettings(patch) {
  const next = { ...getAlarmSettings(), ...patch }
  try { localStorage.setItem(ALARM_SETTINGS_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  return next
}

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window

export async function requestPermission() {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.requestPermission()
}

export async function notify(title, body, tag) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false
  const icon = `${import.meta.env.BASE_URL}icon-192.png`
  const opts = { body, tag, icon, badge: icon, requireInteraction: true, vibrate: [250, 120, 250] }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) { await reg.showNotification(title, opts); return true }
  } catch { /* fall back to page notification */ }
  new Notification(title, opts)
  return true
}

// Offline Web Audio synthesizer (works without network or MP3 files).
export function playAlarmChime(kind = 'due') {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return false
    const ctx = new Ctx()
    const notes = kind === 'missed'
      ? [{ f: 587.33, t: 0, d: 0.16 }, { f: 440, t: 0.2, d: 0.2 }, { f: 587.33, t: 0.48, d: 0.16 }, { f: 440, t: 0.68, d: 0.28 }]
      : [{ f: 523.25, t: 0, d: 0.16 }, { f: 659.25, t: 0.18, d: 0.18 }, { f: 783.99, t: 0.38, d: 0.3 }]
    for (const n of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = kind === 'missed' ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(n.f, ctx.currentTime + n.t)
      gain.gain.setValueAtTime(0.001, ctx.currentTime + n.t)
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + n.t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.t + n.d)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + n.t)
      osc.stop(ctx.currentTime + n.t + n.d + 0.02)
    }
    setTimeout(() => ctx.close?.().catch(() => {}), 1500)
    return true
  } catch {
    return false
  }
}

export function vibrateAlarm(kind = 'due') {
  try {
    if (navigator.vibrate) {
      navigator.vibrate(kind === 'missed' ? [300, 120, 300, 120, 300] : [220, 100, 220])
    }
  } catch { /* ignore */ }
}

export function updateAppBadge(count) {
  try {
    if (count > 0 && navigator.setAppBadge) navigator.setAppBadge(count).catch(() => {})
    else if (count === 0 && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {})
  } catch { /* ignore */ }
}

// Snooze support
function readSnoozed() {
  try { return JSON.parse(localStorage.getItem(SNOOZE_KEY) || '{}') } catch { return {} }
}
function writeSnoozed(map) {
  try { localStorage.setItem(SNOOZE_KEY, JSON.stringify(map)) } catch { /* ignore */ }
}
export function snoozeSlot(slotKey, minutes = 10) {
  const map = readSnoozed()
  map[slotKey] = Date.now() + minutes * 60000
  writeSnoozed(map)
}
export function clearSnooze(slotKey) {
  const map = readSnoozed()
  if (slotKey in map) {
    delete map[slotKey]
    writeSnoozed(map)
  }
}

// Slots that became due in the last `windowMin` minutes and haven't been notified yet (or whose snooze just expired).
export function dueSlots(meds, doses, now = new Date(), windowMin = 15) {
  const sent = readSet(SENT_KEY)
  const snoozed = readSnoozed()
  const nowMs = now.getTime()
  const todaySlots = slotsForDay(meds, now, doses)

  const out = []
  let snoozeChanged = false
  for (const s of todaySlots) {
    if (s.log) {
      if (s.key in snoozed) { delete snoozed[s.key]; snoozeChanged = true }
      continue
    }
    const snoozeUntil = snoozed[s.key]
    if (snoozeUntil) {
      if (nowMs >= snoozeUntil) {
        delete snoozed[s.key]
        snoozeChanged = true
        out.push(s)
      }
      continue
    }
    if (s.at <= now && nowMs - s.at.getTime() < windowMin * 60000 && !sent.has(s.key)) {
      sent.add(s.key)
      out.push(s)
    }
  }
  if (out.length) writeSet(SENT_KEY, sent)
  if (snoozeChanged) writeSnoozed(snoozed)
  return out
}

// Detects doses that were NOT taken after the grace period (default 30 min), plus missed doses from yesterday.
export function missedSlots(meds, doses, now = new Date(), graceMin = 30) {
  const sent = readSet(MISSED_SENT_KEY)
  const snoozed = readSnoozed()
  const nowMs = now.getTime()
  const graceMs = Math.max(5, Number(graceMin) || 30) * 60000

  const allMissedToday = slotsForDay(meds, now, doses)
    .filter((s) => !s.log && nowMs - s.at.getTime() >= graceMs)
    .map((s) => ({ ...s, lateMinutes: Math.round((nowMs - s.at.getTime()) / 60000) }))

  const newlyMissed = []
  for (const s of allMissedToday) {
    if (snoozed[s.key] && nowMs < snoozed[s.key]) continue
    if (!sent.has(s.key)) {
      sent.add(s.key)
      newlyMissed.push(s)
    }
  }
  if (newlyMissed.length) writeSet(MISSED_SENT_KEY, sent)

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const missedYesterday = slotsForDay(meds, yesterday, doses).filter((s) => !s.log)

  return { allMissedToday, newlyMissed, missedYesterday }
}

export function formatLateDuration(mins) {
  if (mins < 60) return `${mins} min`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m ? `${h}h ${m}min` : `${h}h`
}

export function buildMissedDoseAlertText({ patientName, missedToday = [], missedYesterday = [] }) {
  const lines = [`⚠ Aviso MedTracker — ${patientName || 'Paciente'}`]
  if (missedToday.length) {
    lines.push('Doses ainda não tomadas hoje:')
    for (const s of missedToday) {
      lines.push(`• ${s.med.name}${s.med.dosage ? ` (${s.med.dosage})` : ''} — ${s.time} (atrasada há ${formatLateDuration(s.lateMinutes)})`)
    }
  }
  if (missedYesterday.length) {
    lines.push('', 'Doses não registradas ontem:')
    for (const s of missedYesterday) {
      lines.push(`• ${s.med.name}${s.med.dosage ? ` (${s.med.dosage})` : ''} — ${s.time}`)
    }
  }
  return lines.join('\n')
}

// Calendar file: one daily repeating event with an alarm per dose time + follow-up missed-dose check alarm.
export function buildICS(meds) {
  const esc = (s) => String(s || '').replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n')
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MedTracker Pro//PT-BR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:MedTracker - Doses']
  for (const m of meds.filter((x) => x.active && !x.as_needed)) {
    const start = (m.start_date || ymd(new Date())).replace(/-/g, '')
    for (const t of medTimes(m)) {
      const until = m.end_date ? `;UNTIL=${m.end_date.replace(/-/g, '')}T235959` : ''
      lines.push(
        'BEGIN:VEVENT',
        `UID:${m.id}-${t.replace(':', '')}@medtracker-pro`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${start}T${t.replace(':', '')}00`,
        'DURATION:PT10M',
        `RRULE:FREQ=DAILY${until}`,
        `SUMMARY:${esc(`💊 ${m.name}${m.dosage ? ` - ${m.dosage}` : ''}`)}`,
        `DESCRIPTION:${esc([m.with_food ? 'Tomar com alimento.' : '', m.notes].filter(Boolean).join(' '))}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`Hora de tomar ${m.name}`)}`, 'TRIGGER:PT0M', 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`Conferir se tomou ${m.name}`)}`, 'TRIGGER:PT30M', 'END:VALARM',
        'END:VEVENT',
      )
    }
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function download(filename, content, type = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
