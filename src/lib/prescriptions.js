// Local vault for saved prescription photos/prints (kept on-device so images never hit DB limits).

const listeners = new Set()
const emit = () => listeners.forEach((fn) => fn())
export const onPrescriptionsChange = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

const keyFor = (userId) => `mt.prescriptions.${userId || 'local'}`

export function listPrescriptions(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(keyFor(userId)) || '[]')
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

export function savePrescription(userId, item) {
  const rows = listPrescriptions(userId)
  const next = {
    id: item.id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`),
    created_at: item.created_at || new Date().toISOString(),
    title: item.title || 'Receituário',
    doctor_name: item.doctor_name || '',
    doctor_crm: item.doctor_crm || '',
    date: item.date || new Date().toISOString().slice(0, 10),
    expires_at: item.expires_at || '',
    medications: Array.isArray(item.medications) ? item.medications : [],
    notes: item.notes || '',
    image_data: item.image_data || '',
  }
  const updated = [next, ...rows].slice(0, 24)
  localStorage.setItem(keyFor(userId), JSON.stringify(updated))
  emit()
  return next
}

export function expiringPrescriptions(userId, withinDays = 7, now = new Date()) {
  const rows = listPrescriptions(userId).filter((r) => r.expires_at)
  const todayMs = new Date(now.toDateString()).getTime()
  return rows
    .map((r) => {
      const expMs = new Date(`${r.expires_at}T00:00`).getTime()
      const daysLeft = Math.round((expMs - todayMs) / 86400000)
      return { ...r, daysLeft }
    })
    .filter((r) => r.daysLeft <= withinDays)
    .sort((a, b) => a.daysLeft - b.daysLeft)
}

export function removePrescription(userId, id) {
  const rows = listPrescriptions(userId).filter((r) => r.id !== id)
  localStorage.setItem(keyFor(userId), JSON.stringify(rows))
  emit()
}

export async function fileToCompressedDataUrl(file, maxDim = 1280, quality = 0.82) {
  if (!file) throw new Error('Arquivo não informado')
  if (file.type === 'application/pdf') {
    throw new Error('Para salvar na galeria de prints, envie uma imagem (JPG, PNG ou print de tela).')
  }
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file)
      const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bmp.width * scale))
      canvas.height = Math.max(1, Math.round(bmp.height * scale))
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
      bmp.close?.()
      return canvas.toDataURL('image/jpeg', quality)
    } catch {
      // Fall back to FileReader below
    }
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem'))
    reader.readAsDataURL(file)
  })
}

