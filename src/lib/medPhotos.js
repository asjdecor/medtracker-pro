// Compressed local thumbnail storage for medication boxes/tablets (helps elderly patients recognize pills visually).

const listeners = new Set()
const emit = () => listeners.forEach((fn) => fn())
export const onMedPhotosChange = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

const keyFor = (userId) => `mt.medPhotos.${userId || 'local'}`

function readMap(userId) {
  try {
    return JSON.parse(localStorage.getItem(keyFor(userId)) || '{}')
  } catch {
    return {}
  }
}

function writeMap(userId, map) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(map))
    emit()
  } catch {
    // storage full or unavailable
  }
}

export function getMedPhoto(userId, medId) {
  if (!medId) return null
  return readMap(userId)[medId] || null
}

export function setMedPhoto(userId, medId, dataUrl) {
  if (!medId) return
  const map = readMap(userId)
  if (dataUrl) map[medId] = dataUrl
  else delete map[medId]
  writeMap(userId, map)
}

export async function compressMedBoxPhoto(file, maxDim = 360, quality = 0.78) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Envie uma imagem da caixa ou comprimido')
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
      // fallback below
    }
  }
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error('Falha ao ler imagem'))
    r.readAsDataURL(file)
  })
}
