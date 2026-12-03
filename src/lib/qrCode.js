// Lightweight, 100% offline QR Code generator (Byte mode, ECC Level L, Versions 1..15).
// Used on the Emergency Card so paramedics can scan medical details offline with any phone camera.

const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)
{
  let x = 1
  for (let i = 0; i < 255; i++) {
    EXP[i] = x
    LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]
}

const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0)

function rsPoly(ecCount) {
  let p = [1]
  for (let i = 0; i < ecCount; i++) {
    const next = new Array(p.length + 1).fill(0)
    const root = EXP[i]
    for (let j = 0; j < p.length; j++) {
      next[j] ^= p[j]
      next[j + 1] ^= gfMul(p[j], root)
    }
    p = next
  }
  return p
}

function rsRemainder(data, ecCount) {
  const gen = rsPoly(ecCount)
  const buf = new Uint8Array(data.length + ecCount)
  buf.set(data)
  for (let i = 0; i < data.length; i++) {
    const factor = buf[i]
    if (!factor) continue
    for (let j = 0; j < gen.length; j++) {
      buf[i + j] ^= gfMul(gen[j], factor)
    }
  }
  return buf.slice(data.length)
}

// Version table (Level L): [version, dataCodewords, ecPerBlock, blocksG1, dcG1, blocksG2, dcG2, alignCenters]
const VERSIONS = [
  [1, 19, 7, 1, 19, 0, 0, []],
  [2, 34, 10, 1, 34, 0, 0, [6, 18]],
  [3, 55, 15, 1, 55, 0, 0, [6, 22]],
  [4, 80, 20, 1, 80, 0, 0, [6, 26]],
  [5, 108, 26, 1, 108, 0, 0, [6, 30]],
  [6, 136, 18, 2, 68, 0, 0, [6, 34]],
  [7, 156, 20, 2, 78, 0, 0, [6, 22, 38]],
  [8, 194, 24, 2, 97, 0, 0, [6, 24, 42]],
  [9, 232, 30, 2, 116, 0, 0, [6, 26, 46]],
  [10, 274, 18, 2, 68, 2, 69, [6, 28, 50]],
  [11, 324, 20, 4, 81, 0, 0, [6, 30, 54]],
  [12, 370, 24, 2, 92, 2, 93, [6, 32, 58]],
  [13, 428, 26, 4, 107, 0, 0, [6, 34, 62]],
  [14, 461, 30, 3, 115, 1, 116, [6, 26, 46, 66]],
  [15, 523, 22, 5, 87, 1, 88, [6, 26, 48, 70]],
]

function encodeBytes(text) {
  const bytes = new TextEncoder().encode(text)
  let spec = VERSIONS.find((v) => {
    const headerBytes = v[0] <= 9 ? 2 : 3
    return bytes.length + headerBytes <= v[1]
  })
  if (!spec) {
    spec = VERSIONS[VERSIONS.length - 1]
  }
  const [ver, totalDc, ecPerBlock, b1, dc1, b2, dc2, align] = spec
  const maxBytes = totalDc - (ver <= 9 ? 2 : 3)
  const payload = bytes.slice(0, maxBytes)

  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1)
  }
  pushBits(0b0100, 4) // Byte mode
  pushBits(payload.length, ver <= 9 ? 8 : 16)
  for (const b of payload) pushBits(b, 8)
  for (let i = 0; i < 4 && bits.length < totalDc * 8; i++) bits.push(0)
  while (bits.length % 8) bits.push(0)

  const dc = []
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]
    dc.push(v)
  }
  let padToggle = 0
  while (dc.length < totalDc) {
    dc.push(padToggle ? 0x11 : 0xec)
    padToggle ^= 1
  }

  // Split into RS blocks and interleave
  const blocks = []
  const ecs = []
  let offset = 0
  for (let i = 0; i < b1; i++) {
    const slice = dc.slice(offset, offset + dc1)
    offset += dc1
    blocks.push(slice)
    ecs.push(rsRemainder(slice, ecPerBlock))
  }
  for (let i = 0; i < b2; i++) {
    const slice = dc.slice(offset, offset + dc2)
    offset += dc2
    blocks.push(slice)
    ecs.push(rsRemainder(slice, ecPerBlock))
  }

  const codewords = []
  const maxDcBlock = Math.max(dc1, dc2)
  for (let i = 0; i < maxDcBlock; i++) {
    for (const blk of blocks) if (i < blk.length) codewords.push(blk[i])
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecs) codewords.push(ec[i])
  }

  return { ver, align, codewords }
}

function buildMatrix({ ver, align, codewords }) {
  const n = ver * 4 + 17
  const mat = Array.from({ length: n }, () => new Int8Array(n).fill(-1))
  const reserved = Array.from({ length: n }, () => new Uint8Array(n))

  const setFixed = (r, c, val) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      mat[r][c] = val ? 1 : 0
      reserved[r][c] = 1
    }
  }

  const finder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc
        if (r < 0 || r >= n || c < 0 || c >= n) continue
        const on = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4))
        setFixed(r, c, on)
      }
    }
  }
  finder(0, 0)
  finder(0, n - 7)
  finder(n - 7, 0)

  // Alignment patterns
  for (const r0 of align) {
    for (const c0 of align) {
      if (reserved[r0][c0]) continue
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1
          setFixed(r0 + dr, c0 + dc, on)
        }
      }
    }
  }

  // Timing patterns & dark module
  for (let i = 8; i < n - 8; i++) {
    setFixed(6, i, i % 2 === 0)
    setFixed(i, 6, i % 2 === 0)
  }
  setFixed(n - 8, 8, true)

  // Reserve format info & version info
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = 1
      reserved[i][8] = 1
    }
  }
  for (let i = n - 8; i < n; i++) {
    reserved[8][i] = 1
    reserved[i][8] = 1
  }
  if (ver >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = n - 11; j < n - 8; j++) {
        reserved[i][j] = 1
        reserved[j][i] = 1
      }
    }
  }

  // Place data bits (zig-zag upward/downward)
  const bitList = []
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b--) bitList.push((cw >> b) & 1)
  }
  let bi = 0
  let up = true
  for (let c = n - 1; c > 0; c -= 2) {
    if (c === 6) c--
    for (let step = 0; step < n; step++) {
      const r = up ? n - 1 - step : step
      for (let dc = 0; dc < 2; dc++) {
        const col = c - dc
        if (!reserved[r][col]) {
          mat[r][col] = bi < bitList.length ? bitList[bi++] : 0
        }
      }
    }
    up = !up
  }

  // Apply mask 0 ((r + c) % 2 === 0) and write format/version bits
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!reserved[r][c] && (r + c) % 2 === 0) mat[r][c] ^= 1
    }
  }

  // Format bits for ECC L (01) + Mask 0 (000) -> 01000 -> BCH = 111011111000100
  const fmt = 0b111011111000100
  const fmtCoords1 = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]
  const fmtCoords2 = [[n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8], [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1]]
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >> (14 - i)) & 1
    mat[fmtCoords1[i][0]][fmtCoords1[i][1]] = bit
    mat[fmtCoords2[i][0]][fmtCoords2[i][1]] = bit
  }

  if (ver >= 7) {
    let v = ver << 12
    const g = 0x1f25
    for (let i = 5; i >= 0; i--) {
      if ((v >> (i + 12)) & 1) v ^= g << i
    }
    const verBits = (ver << 12) | v
    for (let i = 0; i < 18; i++) {
      const bit = (verBits >> i) & 1
      const a = Math.floor(i / 3), b = n - 11 + (i % 3)
      mat[a][b] = bit
      mat[b][a] = bit
    }
  }

  return mat
}

export function generateQrMatrix(text) {
  return buildMatrix(encodeBytes(String(text || '')))
}

export function drawQrOnCanvas(ctx, text, x, y, size, darkColor = '#1B2521', lightColor = '#FFFFFF') {
  const mat = generateQrMatrix(text)
  const n = mat.length
  const quiet = 2
  const cell = size / (n + quiet * 2)
  ctx.fillStyle = lightColor
  ctx.fillRect(x, y, size, size)
  ctx.fillStyle = darkColor
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c]) {
        ctx.fillRect(x + (c + quiet) * cell, y + (r + quiet) * cell, Math.ceil(cell), Math.ceil(cell))
      }
    }
  }
}
