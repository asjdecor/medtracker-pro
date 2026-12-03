// Pure-JS digital PDF text extractor (supports uncompressed & FlateDecode streams via browser DecompressionStream).
// Allows zero-cost, 100% offline text extraction from digital Brazilian prescriptions (e.g. Memed, CFM).

function decodePdfLiteral(str) {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\([()\\])/g, '$1')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)))
}

function parseTextOperators(streamText) {
  const chunks = []
  const btRegex = /BT\b([\s\S]*?)\bET/g
  let btMatch
  while ((btMatch = btRegex.exec(streamText)) !== null) {
    const block = btMatch[1]
    // Match (text) Tj or [(text)...] TJ
    const opRegex = /\[((?:\\.|[^\]])*)\]\s*TJ|\(((?:\\.|[^)])*)\)\s*(?:Tj|'|")/g
    let op
    let line = ''
    while ((op = opRegex.exec(block)) !== null) {
      if (op[2] != null) {
        line += decodePdfLiteral(op[2])
      } else if (op[1] != null) {
        const inner = /\(((?:\\.|[^)])*)\)/g
        let part
        while ((part = inner.exec(op[1])) !== null) {
          line += decodePdfLiteral(part[1])
        }
      }
      if (/\b(?:T\*|Td|TD)\b/.test(block.slice(op.index, op.index + 30))) line += '\n'
    }
    if (line.trim()) chunks.push(line.trim())
  }
  return chunks.join('\n')
}

async function tryInflate(bytes) {
  if (typeof DecompressionStream !== 'function') return null
  for (const format of ['deflate', 'deflate-raw']) {
    try {
      const ds = new DecompressionStream(format)
      const writer = ds.writable.getWriter()
      writer.write(bytes)
      writer.close()
      const buf = await new Response(ds.readable).arrayBuffer()
      return new TextDecoder('latin1').decode(buf)
    } catch {
      // try next format
    }
  }
  return null
}

export async function extractTextFromPdfFile(file) {
  if (!file) return ''
  const buf = await file.arrayBuffer()
  const bytes = new Uint8Array(buf)
  const raw = new TextDecoder('latin1').decode(bytes)

  const collected = []
  const streamRegex = /<<([\s\S]*?)>>\s*stream\r?\n/g
  let m
  while ((m = streamRegex.exec(raw)) !== null) {
    const dict = m[1]
    const start = m.index + m[0].length
    const endIdx = raw.indexOf('endstream', start)
    if (endIdx < 0) continue

    const isFlate = /\/FlateDecode\b/.test(dict)
    let textChunk = ''
    if (isFlate) {
      const slice = bytes.slice(start, endIdx)
      const inflated = await tryInflate(slice)
      if (inflated) textChunk = parseTextOperators(inflated)
    } else {
      textChunk = parseTextOperators(raw.slice(start, endIdx))
    }
    if (textChunk) collected.push(textChunk)
  }

  return collected
    .join('\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
