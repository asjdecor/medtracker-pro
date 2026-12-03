// Curated Brazilian prescription medications, clinical abbreviations, and offline handwriting/fragment decoder.

export const BRAZILIAN_MEDICATIONS = [
  { name: 'Losartana Potássica', dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido' },
  { name: 'Hidroclorotiazida', dosages: ['12,5 mg', '25 mg', '50 mg'], form: 'comprimido' },
  { name: 'Enalapril', dosages: ['5 mg', '10 mg', '20 mg'], form: 'comprimido' },
  { name: 'Captopril', dosages: ['25 mg', '50 mg'], form: 'comprimido' },
  { name: 'Anlodipino', dosages: ['5 mg', '10 mg'], form: 'comprimido' },
  { name: 'Atenolol', dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido' },
  { name: 'Propranolol', dosages: ['10 mg', '40 mg'], form: 'comprimido' },
  { name: 'Carvedilol', dosages: ['3,125 mg', '6,25 mg', '12,5 mg', '25 mg'], form: 'comprimido' },
  { name: 'Metoprolol (Succinato)', dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido' },
  { name: 'Valsartana', dosages: ['80 mg', '160 mg', '320 mg'], form: 'comprimido' },
  { name: 'Furosemida', dosages: ['40 mg'], form: 'comprimido' },
  { name: 'Espironolactona', dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido' },
  { name: 'Indapamida', dosages: ['1,5 mg', '2,5 mg'], form: 'comprimido' },
  { name: 'Clortalidona', dosages: ['12,5 mg', '25 mg'], form: 'comprimido' },
  { name: 'AAS (Ácido Acetilsalicílico)', dosages: ['100 mg', '500 mg'], form: 'comprimido' },
  { name: 'Clopidogrel', dosages: ['75 mg'], form: 'comprimido' },
  { name: 'Rivaroxabana', dosages: ['10 mg', '15 mg', '20 mg'], form: 'comprimido' },
  { name: 'Apixabana', dosages: ['2,5 mg', '5 mg'], form: 'comprimido' },
  { name: 'Varfarina', dosages: ['5 mg'], form: 'comprimido' },
  { name: 'Amiodarona', dosages: ['200 mg'], form: 'comprimido' },
  { name: 'Digoxina', dosages: ['0,25 mg'], form: 'comprimido' },
  { name: 'Sinvastatina', dosages: ['10 mg', '20 mg', '40 mg'], form: 'comprimido' },
  { name: 'Atorvastatina', dosages: ['10 mg', '20 mg', '40 mg', '80 mg'], form: 'comprimido' },
  { name: 'Rosuvastatina', dosages: ['5 mg', '10 mg', '20 mg', '40 mg'], form: 'comprimido' },
  { name: 'Metformina', dosages: ['500 mg', '850 mg', '1000 mg'], form: 'comprimido' },
  { name: 'Glifage XR', dosages: ['500 mg', '750 mg', '1000 mg'], form: 'comprimido' },
  { name: 'Glibenclamida', dosages: ['5 mg'], form: 'comprimido' },
  { name: 'Gliclazida', dosages: ['30 mg', '60 mg'], form: 'comprimido' },
  { name: 'Glimepirida', dosages: ['1 mg', '2 mg', '4 mg'], form: 'comprimido' },
  { name: 'Dapagliflozina', dosages: ['10 mg'], form: 'comprimido' },
  { name: 'Empagliflozina', dosages: ['10 mg', '25 mg'], form: 'comprimido' },
  { name: 'Sitagliptina', dosages: ['50 mg', '100 mg'], form: 'comprimido' },
  { name: 'Insulina NPH', dosages: ['10 UI', '20 UI'], form: 'injeção' },
  { name: 'Insulina Regular', dosages: ['10 UI'], form: 'injeção' },
  { name: 'Levotiroxina Sódica (Puran T4)', dosages: ['25 mcg', '50 mcg', '75 mcg', '88 mcg', '100 mcg', '125 mcg'], form: 'comprimido' },
  { name: 'Omeprazol', dosages: ['20 mg', '40 mg'], form: 'cápsula' },
  { name: 'Pantoprazol', dosages: ['20 mg', '40 mg'], form: 'comprimido' },
  { name: 'Esomeprazol', dosages: ['20 mg', '40 mg'], form: 'comprimido' },
  { name: 'Domperidona', dosages: ['10 mg'], form: 'comprimido' },
  { name: 'Bromoprida', dosages: ['10 mg'], form: 'cápsula' },
  { name: 'Metoclopramida (Plasil)', dosages: ['10 mg'], form: 'comprimido' },
  { name: 'Ondansetrona', dosages: ['4 mg', '8 mg'], form: 'comprimido' },
  { name: 'Simeticona', dosages: ['40 mg', '125 mg'], form: 'cápsula' },
  { name: 'Lactulose', dosages: ['15 ml'], form: 'xarope' },
  { name: 'Dipirona Sódica', dosages: ['500 mg', '1 g', '30 gotas'], form: 'comprimido' },
  { name: 'Paracetamol', dosages: ['500 mg', '750 mg'], form: 'comprimido' },
  { name: 'Ibuprofeno', dosages: ['400 mg', '600 mg'], form: 'comprimido' },
  { name: 'Nimesulida', dosages: ['100 mg'], form: 'comprimido' },
  { name: 'Diclofenaco Sódico', dosages: ['50 mg'], form: 'comprimido' },
  { name: 'Cetoprofeno', dosages: ['100 mg', '150 mg'], form: 'comprimido' },
  { name: 'Tramadol', dosages: ['50 mg', '100 mg'], form: 'cápsula' },
  { name: 'Ciclobenzaprina', dosages: ['5 mg', '10 mg'], form: 'comprimido' },
  { name: 'Amoxicilina', dosages: ['500 mg', '875 mg'], form: 'cápsula' },
  { name: 'Amoxicilina + Clavulanato', dosages: ['875/125 mg', '500/125 mg'], form: 'comprimido' },
  { name: 'Azitromicina', dosages: ['500 mg'], form: 'comprimido' },
  { name: 'Cefalexina', dosages: ['500 mg'], form: 'cápsula' },
  { name: 'Ciprofloxacino', dosages: ['500 mg'], form: 'comprimido' },
  { name: 'Levofloxacino', dosages: ['500 mg', '750 mg'], form: 'comprimido' },
  { name: 'Sulfametoxazol + Trimetoprima', dosages: ['800/160 mg'], form: 'comprimido' },
  { name: 'Nitrofurantoína', dosages: ['100 mg'], form: 'cápsula' },
  { name: 'Prednisona', dosages: ['5 mg', '20 mg'], form: 'comprimido' },
  { name: 'Prednisolona', dosages: ['3 mg/ml', '20 mg'], form: 'solução' },
  { name: 'Dexametasona', dosages: ['4 mg'], form: 'comprimido' },
  { name: 'Loratadina', dosages: ['10 mg'], form: 'comprimido' },
  { name: 'Desloratadina', dosages: ['5 mg'], form: 'comprimido' },
  { name: 'Fexofenadina', dosages: ['120 mg', '180 mg'], form: 'comprimido' },
  { name: 'Salbutamol', dosages: ['100 mcg (2 jatos)'], form: 'inalador' },
  { name: 'Budesonida', dosages: ['200 mcg', '400 mcg'], form: 'inalador' },
  { name: 'Formoterol + Budesonida', dosages: ['12/400 mcg'], form: 'inalador' },
  { name: 'Sertralina', dosages: ['25 mg', '50 mg', '100 mg'], form: 'comprimido' },
  { name: 'Fluoxetina', dosages: ['20 mg'], form: 'cápsula' },
  { name: 'Escitalopram', dosages: ['10 mg', '15 mg', '20 mg'], form: 'comprimido' },
  { name: 'Citalopram', dosages: ['20 mg'], form: 'comprimido' },
  { name: 'Venlafaxina', dosages: ['75 mg', '150 mg'], form: 'cápsula' },
  { name: 'Duloxetina', dosages: ['30 mg', '60 mg'], form: 'cápsula' },
  { name: 'Amitriptilina', dosages: ['25 mg', '75 mg'], form: 'comprimido' },
  { name: 'Trazodona', dosages: ['50 mg', '100 mg', '150 mg'], form: 'comprimido' },
  { name: 'Quetiapina', dosages: ['25 mg', '100 mg'], form: 'comprimido' },
  { name: 'Clonazepam (Rivotril)', dosages: ['0,5 mg', '2 mg', '5 gotas'], form: 'comprimido' },
  { name: 'Alprazolam', dosages: ['0,25 mg', '0,5 mg', '1 mg'], form: 'comprimido' },
  { name: 'Diazepam', dosages: ['5 mg', '10 mg'], form: 'comprimido' },
  { name: 'Zolpidem', dosages: ['5 mg', '10 mg'], form: 'comprimido' },
  { name: 'Donepezila', dosages: ['5 mg', '10 mg'], form: 'comprimido' },
  { name: 'Memantina', dosages: ['10 mg', '20 mg'], form: 'comprimido' },
  { name: 'Levodopa + Benserazida (Prolopa)', dosages: ['100/25 mg', '200/50 mg'], form: 'comprimido' },
  { name: 'Pregabalina', dosages: ['75 mg', '150 mg'], form: 'cápsula' },
  { name: 'Gabapentina', dosages: ['300 mg', '400 mg'], form: 'cápsula' },
  { name: 'Carbamazepina', dosages: ['200 mg', '400 mg'], form: 'comprimido' },
  { name: 'Alendronato de Sódio', dosages: ['70 mg'], form: 'comprimido' },
  { name: 'Carbonato de Cálcio + Vitamina D', dosages: ['500 mg + 400 UI'], form: 'comprimido' },
  { name: 'Vitamina D3 (Colecalciferol)', dosages: ['1000 UI', '2000 UI', '7000 UI'], form: 'cápsula' },
  { name: 'Vitamina B12 (Cianocobalamina)', dosages: ['1000 mcg', '5000 mcg'], form: 'comprimido' },
  { name: 'Sulfato Ferroso', dosages: ['40 mg'], form: 'comprimido' },
  { name: 'Ácido Fólico', dosages: ['5 mg'], form: 'comprimido' },
  { name: 'Alopurinol', dosages: ['100 mg', '300 mg'], form: 'comprimido' },
  { name: 'Tansulosina', dosages: ['0,4 mg'], form: 'cápsula' },
  { name: 'Finasterida', dosages: ['5 mg'], form: 'comprimido' },
  { name: 'Latanoprosta (Colírio)', dosages: ['1 gota'], form: 'gotas' },
  { name: 'Timolol (Colírio)', dosages: ['1 gota'], form: 'gotas' },
]

export const MEDICAL_ABBREVIATIONS = [
  { abbr: 'VO', meaning: 'Via oral (engolir pela boca)' },
  { abbr: 'SL', meaning: 'Sublingual (embaixo da língua)' },
  { abbr: 'cp / comp / cpr', meaning: 'Comprimido(s)' },
  { abbr: 'caps', meaning: 'Cápsula(s)' },
  { abbr: 'gts', meaning: 'Gotas' },
  { abbr: '12/12h', meaning: 'A cada 12 horas (2x ao dia — ex.: 08:00 e 20:00)' },
  { abbr: '8/8h', meaning: 'A cada 8 horas (3x ao dia — ex.: 08:00, 16:00 e 00:00)' },
  { abbr: '6/6h', meaning: 'A cada 6 horas (4x ao dia)' },
  { abbr: '24/24h / 1x/d', meaning: 'Uma vez ao dia' },
  { abbr: 'ACM', meaning: 'A critério médico' },
  { abbr: 'SOS / SN', meaning: 'Se necessário (em caso de dor, febre etc.)' },
  { abbr: 'Jej / em jejum', meaning: 'Tomar em jejum (antes do café da manhã)' },
  { abbr: 'Após ref', meaning: 'Tomar após a refeição (com alimento)' },
  { abbr: 'Uso contínuo', meaning: 'Tomar diariamente sem data de término' },
]

const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

function levenshtein(a, b) {
  const m = a.length, n = b.length
  if (!m) return n
  if (!n) return m
  const dp = Array.from({ length: m + 1 }, (_, i) => [i])
  for (let j = 1; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
  }
  return dp[m][n]
}

export function suggestMedicationMatches(query, limit = 5) {
  const q = normalize(query)
  if (!q || q.length < 2) return []
  const qWords = q.split(' ').filter((w) => w.length >= 2 && !/^\d+(mg|mcg|g|ml|ui)?$/.test(w))
  const token = qWords[0] || q

  const scored = BRAZILIAN_MEDICATIONS.map((med) => {
    const target = normalize(med.name)
    const firstWord = target.split(' ')[0]
    let score = 0
    if (target.includes(token)) score += 90
    if (firstWord.startsWith(token)) score += 100
    const dist = levenshtein(token, firstWord.slice(0, Math.max(token.length, firstWord.length)))
    const maxLen = Math.max(token.length, firstWord.length)
    const ratio = 1 - dist / maxLen
    score += Math.round(ratio * 80)
    // Phonetic bonus: z↔s, ph↔f, y↔i, th↔t, ll↔l
    const phonetic = (x) => x.replace(/z/g, 's').replace(/ph/g, 'f').replace(/y/g, 'i').replace(/th/g, 't').replace(/(.)\1+/g, '$1')
    if (phonetic(firstWord).startsWith(phonetic(token))) score += 45
    return { med, score }
  })

  return scored
    .filter((x) => x.score >= 55)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.med)
}

export function decodePrescriptionLineOffline(rawLine) {
  const line = String(rawLine || '').trim()
  if (!line) return null
  const low = normalize(line)

  // Extract concentration like 50mg, 850 mg, 20mcg, 1g
  const concMatch = line.match(/(\d+(?:[.,]\d+)?\s*(?:mg|mcg|g|ml|ui))/i)
  const conc = concMatch ? concMatch[1].replace(/\s+/g, ' ') : ''

  // Match medication name from dictionary using non-numeric leading tokens
  const matches = suggestMedicationMatches(line, 3)
  const bestMed = matches[0]
  const name = bestMed
    ? `${bestMed.name}${conc ? ` ${conc}` : bestMed.dosages[0] ? ` ${bestMed.dosages[0]}` : ''}`
    : line.split(/[-–,:;]/)[0].trim()

  // Form
  let form = bestMed?.form || 'comprimido'
  if (/\b(gts|gotas)\b/.test(low)) form = 'gotas'
  else if (/\b(caps|capsula|capsulas)\b/.test(low)) form = 'cápsula'
  else if (/\b(xarope|xpe)\b/.test(low)) form = 'xarope'
  else if (/\b(pomada|creme|gel)\b/.test(low)) form = 'pomada/creme'
  else if (/\b(jato|jatos|spray|inalador)\b/.test(low)) form = 'inalador'
  else if (/\b(inj|injecao|ui|ampola)\b/.test(low)) form = 'injeção'

  // Dosage per intake
  const doseNumMatch = line.match(/(\d+(?:[.,]\d+)?)\s*(?:cp|comp|cpr|comprimido|caps|capsula|gt|gts|gota|gotas|ml|jato|jatos)\b/i)
  const dosage = doseNumMatch ? `${doseNumMatch[1]} ${form}` : `1 ${form}`

  // Schedule & times
  let as_needed = /\b(sos|sn|se necessario|acm|se dor|se febre)\b/.test(low)
  let frequency_hours = 0
  let times = []

  if (!as_needed) {
    if (/\b24\s*\/\s*24|1x\s*(ao\s*)?dia|1x\/d|uma vez ao dia\b/.test(low)) {
      frequency_hours = 24
      times = ['08:00']
    } else if (/\b12\s*\/\s*12|2x\s*(ao\s*)?dia|2x\/d|duas vezes\b/.test(low)) {
      frequency_hours = 12
      times = ['08:00', '20:00']
    } else if (/\b8\s*\/\s*8|3x\s*(ao\s*)?dia|3x\/d|tres vezes\b/.test(low)) {
      frequency_hours = 8
      times = ['08:00', '16:00', '00:00']
    } else if (/\b6\s*\/\s*6|4x\s*(ao\s*)?dia|4x\/d|quatro vezes\b/.test(low)) {
      frequency_hours = 6
      times = ['06:00', '12:00', '18:00', '00:00']
    } else {
      if (/\b(manha|cafe|jejum|jej)\b/.test(low)) times.push('08:00')
      if (/\b(almoco|meio dia)\b/.test(low)) times.push('12:00')
      if (/\b(tarde)\b/.test(low)) times.push('16:00')
      if (/\b(jantar|janta)\b/.test(low)) times.push('20:00')
      if (/\b(noite|deitar|dormir)\b/.test(low)) times.push('22:00')
      if (!times.length) times = ['08:00']
    }
  }

  const durationMatch = line.match(/(?:por|durante)\s*(\d+)\s*dias?/i) || line.match(/(\d+)\s*d(?:ias?)?\b/i)
  const duration_days = durationMatch ? Number(durationMatch[1]) : 0

  const with_food = /\b(apos ref|refeicao|alimento|cafe|almoco|jantar|comida)\b/.test(low) && !/\bjejum|jej\b/.test(low)
  const notesParts = []
  if (/\bjejum|jej\b/.test(low)) notesParts.push('Tomar em jejum')
  if (/\bvo\b/.test(low)) notesParts.push('Via oral')
  if (/\bsl\b/.test(low)) notesParts.push('Via sublingual')
  if (/\bcontinuo\b/.test(low)) notesParts.push('Uso contínuo')

  return {
    name,
    dosage,
    form,
    frequency_hours,
    times: [...new Set(times)].sort(),
    duration_days,
    instructions: notesParts.join(' · ') || line,
    with_food,
    as_needed,
    raw_text: line,
    confidence: bestMed ? 'media' : 'baixa',
    alternatives: matches.slice(1).map((m) => `${m.name}${conc ? ` ${conc}` : m.dosages[0] ? ` ${m.dosages[0]}` : ''}`),
  }
}

