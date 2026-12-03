// Helpers for Brazilian phone numbers, tel: links, and WhatsApp links.

export const digits = (s) => String(s || '').replace(/\D/g, '')

export function formatPhone(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  const d = digits(raw)
  if (!d) return raw
  // Special emergency or 0800 numbers
  if (d.length <= 4) return d
  if (d.startsWith('0800') && d.length === 11) {
    return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`
  }
  // Strip country code +55 if entered
  const local = d.length >= 12 && d.startsWith('55') ? d.slice(2) : d
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`
  }
  if (local.length === 9) {
    return `${local.slice(0, 5)}-${local.slice(5)}`
  }
  if (local.length === 8) {
    return `${local.slice(0, 4)}-${local.slice(4)}`
  }
  return raw
}

export function maskPhoneInput(value) {
  const d = digits(value).slice(0, 11)
  if (!d) return ''
  if (d.startsWith('0800')) {
    if (d.length <= 4) return d
    if (d.length <= 7) return `${d.slice(0, 4)} ${d.slice(4)}`
    return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`
  }
  if (d.length <= 2) return `(${d}`
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function telHref(phone) {
  const d = digits(phone)
  return d ? `tel:${d}` : null
}

export function whatsappHref(phone, text = '') {
  const d = digits(phone)
  if (!d) return null
  const num = d.length <= 11 && !d.startsWith('55') && !d.startsWith('0800') ? `55${d}` : d
  return text ? `https://wa.me/${num}?text=${encodeURIComponent(text)}` : `https://wa.me/${num}`
}

