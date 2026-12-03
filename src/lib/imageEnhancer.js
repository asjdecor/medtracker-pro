// Client-side image preprocessing for hard-to-read handwritten prescriptions ("letra de médico").
// Produces rotated, sharpened, high-contrast images to aid both human reading and Vision AI.

async function loadBitmap(file) {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file)
  }
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e) }
    img.src = url
  })
}

function drawRotated(bitmap, maxDim, rotationDeg = 0) {
  const rad = ((rotationDeg % 360) * Math.PI) / 180
  const swap = Math.abs(rotationDeg % 180) === 90
  const rawW = swap ? bitmap.height : bitmap.width
  const rawH = swap ? bitmap.width : bitmap.height
  const scale = Math.min(1, maxDim / Math.max(rawW, rawH))
  const w = Math.max(1, Math.round(rawW * scale))
  const h = Math.max(1, Math.round(rawH * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.translate(w / 2, h / 2)
  ctx.rotate(rad)
  const dw = Math.round(bitmap.width * scale)
  const dh = Math.round(bitmap.height * scale)
  ctx.drawImage(bitmap, -dw / 2, -dh / 2, dw, dh)
  return canvas
}

// Local adaptive contrast + unsharp mask on luminance channel: suppresses shadows/creases while darkening faint ink.
export function applyHandwritingEnhancement(canvas) {
  const w = canvas.width
  const h = canvas.height
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')
  ctx.drawImage(canvas, 0, 0)

  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const total = w * h
  const lum = new Float32Array(total)

  for (let i = 0, p = 0; i < total; i++, p += 4) {
    // Blue-ink friendly luminance weighting (boosts blue/purple pen darkness against white/yellow paper)
    lum[i] = 0.35 * d[p] + 0.55 * d[p + 1] + 0.1 * d[p + 2]
  }

  // Fast integral image for local mean estimation (handles uneven phone flash / shadows)
  const integral = new Float64Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) {
    let rowSum = 0
    for (let x = 0; x < w; x++) {
      rowSum += lum[y * w + x]
      integral[(y + 1) * (w + 1) + (x + 1)] = integral[y * (w + 1) + (x + 1)] + rowSum
    }
  }

  const radius = Math.max(12, Math.min(36, Math.round(Math.min(w, h) / 28)))
  const sharpened = new Uint8ClampedArray(total)

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius)
    const y1 = Math.min(h - 1, y + radius)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius)
      const x1 = Math.min(w - 1, x + radius)
      const area = (x1 - x0 + 1) * (y1 - y0 + 1)
      const sum =
        integral[(y1 + 1) * (w + 1) + (x1 + 1)] -
        integral[y0 * (w + 1) + (x1 + 1)] -
        integral[(y1 + 1) * (w + 1) + x0] +
        integral[y0 * (w + 1) + x0]
      const localMean = sum / area
      const val = lum[y * w + x]
      // High-contrast boost relative to local paper brightness
      const diff = val - localMean
      let mapped = 248 + diff * 3.1
      if (val < localMean - 14) mapped -= 38
      sharpened[y * w + x] = Math.max(0, Math.min(255, Math.round(mapped)))
    }
  }

  // Subtle 3x3 unsharp pass to crisp cursive stroke edges
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x
      const blur =
        (sharpened[idx - w - 1] + sharpened[idx - w] + sharpened[idx - w + 1] +
          sharpened[idx - 1] + sharpened[idx] + sharpened[idx + 1] +
          sharpened[idx + w - 1] + sharpened[idx + w] + sharpened[idx + w + 1]) / 9
      const crisp = Math.max(0, Math.min(255, Math.round(sharpened[idx] + 0.65 * (sharpened[idx] - blur))))
      const p = idx * 4
      d[p] = crisp
      d[p + 1] = crisp
      d[p + 2] = crisp
      d[p + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  return out
}

function canvasToBlob(canvas, type = 'image/jpeg', quality = 0.9) {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality))
}

export async function generateEnhancedPreviewUrl(file, rotationDeg = 0) {
  if (!file || !file.type.startsWith('image/') || file.type === 'image/gif') return null
  const bmp = await loadBitmap(file)
  const base = drawRotated(bmp, 1400, rotationDeg)
  bmp.close?.()
  const enhanced = applyHandwritingEnhancement(base)
  return enhanced.toDataURL('image/jpeg', 0.88)
}

export async function prepareDualPrescriptionImages(file, rotationDeg = 0) {
  const bmp = await loadBitmap(file)
  const colorCanvas = drawRotated(bmp, 2200, rotationDeg)
  bmp.close?.()
  const enhancedCanvas = applyHandwritingEnhancement(colorCanvas)
  const [colorBlob, enhancedBlob] = await Promise.all([
    canvasToBlob(colorCanvas, 'image/jpeg', 0.9),
    canvasToBlob(enhancedCanvas, 'image/jpeg', 0.9),
  ])
  return { colorBlob: colorBlob || file, enhancedBlob }
}

