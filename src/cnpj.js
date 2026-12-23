// Receita Federal, Cálculo dos dígitos verificadores de CNPJ alfanumérico, seções 1.1 e 1.2.
function digit(text) {
  let sum = 0
  for (let i = 0; i < text.length; i++) {
    const weight = 2 + ((text.length - 1 - i) % 8)
    sum += (text.charCodeAt(i) - 48) * weight
  }
  const rest = sum % 11
  return rest < 2 ? '0' : String(11 - rest)
}

export function checkDigits(base) {
  if (typeof base !== 'string' || base.length !== 12 || /[^A-Z0-9]/.test(base)) {
    throw new TypeError('Informe 12 posições com dígitos ou letras maiúsculas de A a Z.')
  }
  const first = digit(base)
  return first + digit(base + first)
}

export function canonical(value) {
  if (typeof value !== 'string') return null
  const plain = value.length === 14 && /^[A-Z0-9]{12}[0-9]{2}$/.test(value)
  const masked =
    value.length === 18 &&
    /^[A-Z0-9]{2}\.[A-Z0-9]{3}\.[A-Z0-9]{3}\/[A-Z0-9]{4}-[0-9]{2}$/.test(value)
  if (!plain && !masked) return null
  const raw = masked ? value.replace(/[./-]/g, '') : value
  if (raw === '00000000000000' || raw.slice(12) !== checkDigits(raw.slice(0, 12))) return null
  return raw
}

export function formatCnpj(value) {
  const s = canonical(value)
  if (!s) throw new TypeError('Confira o formato e os dois dígitos verificadores.')
  return (
    s.slice(0, 2) +
    '.' +
    s.slice(2, 5) +
    '.' +
    s.slice(5, 8) +
    '/' +
    s.slice(8, 12) +
    '-' +
    s.slice(12)
  )
}

export function samples() {
  return [
    ['alfa-a', '12ABC34501DE'],
    ['alfa-b', '12AMC34501DE'],
    ['numerico', '123456780001'],
    ['zero', '003456780001'],
    ['filial', '12345678AB01'],
    ['raiz', 'X0Y456780001'],
  ].map(([id, base]) => ({ id, cnpj: formatCnpj(base + checkDigits(base)) }))
}

// One letter per fixture makes position-specific filters visible in a long report.
export function positionCases() {
  const base = '123456780001'
  const matrix = []
  for (let i = 0; i < base.length; i++) {
    for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const value = base.slice(0, i) + letter + base.slice(i + 1)
      matrix.push({
        id: 'p' + String(i + 1).padStart(2, '0') + '-' + letter,
        cnpj: value + checkDigits(value),
      })
    }
  }
  return matrix
}
