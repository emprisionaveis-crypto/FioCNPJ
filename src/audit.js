import { canonical } from './cnpj.js'

function nameOf(value) {
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f\u007f-\u009f]/.test(value)) {
    throw new TypeError('Use um nome de etapa e um id de teste sem caracteres de controle.')
  }
  return value
}

function index(rows, reference) {
  if (!Array.isArray(rows) || (reference && !rows.length)) {
    throw new TypeError(
      'Preencha initial com os registros de controle e rows com as leituras de cada etapa.',
    )
  }
  const byId = new Map()
  for (const row of rows) {
    const id = nameOf(row?.id)
    if (byId.has(id))
      throw new TypeError('Cada registro precisa de um id de teste exclusivo. Repetido ' + id)
    const v = row.cnpj
    if (reference && !canonical(v)) throw new TypeError('Confira o CNPJ inicial do registro ' + id)
    byId.set(id, reference ? canonical(v) : v)
  }
  return byId
}

function cause(raw, value) {
  if (value == null || value === '') return 'empty'
  if (typeof value !== 'string') return 'type'
  if (canonical(value) === raw) return null
  if (canonical(value)) return 'substitution'
  if (/[A-Z]/.test(raw) && value === raw.replace(/[A-Z]/g, '')) return 'letters'
  if (
    /^0/.test(raw) &&
    value.length < 14 &&
    raw.endsWith(value) &&
    /^0+$/.test(raw.slice(0, 14 - value.length))
  )
    return 'zero'
  if (
    value.length === 14 &&
    /[a-z]/.test(value) &&
    /^[A-Za-z0-9]+$/.test(value) &&
    value.toUpperCase() === raw
  ) {
    return 'case'
  }
  const compact = value.replace(/[./-]/g, '')
  if (compact === raw) return 'mask'
  if (compact.length === 14 && compact.slice(0, 12) === raw.slice(0, 12)) return 'digits'
  return 'changed'
}

function inspect(reference, step) {
  const name = nameOf(step?.name)
  const current = index(step.rows, false)
  const buckets = new Map()
  const issues = []
  for (const [id, raw] of reference) {
    if (!current.has(id)) {
      issues.push({ code: 'missing', ids: [id] })
      continue
    }
    const value = current.get(id)
    const code = cause(raw, value)
    if (code) issues.push({ code, ids: [id] })
    // Preserve the exact damaged string. Further normalization could invent a collision.
    if ((typeof value === 'string' && value.length) || typeof value === 'number') {
      const key = canonical(value) ?? value
      if (!buckets.has(key)) buckets.set(key, { ids: [], sources: new Set() })
      buckets.get(key).ids.push(id)
      buckets.get(key).sources.add(raw)
    }
  }
  for (const id of current.keys()) {
    if (!reference.has(id)) issues.push({ code: 'extra', ids: [id] })
  }
  for (const { ids, sources } of buckets.values()) {
    if (sources.size > 1) issues.push({ code: 'collision', ids })
  }
  return { name, issues }
}

function summary(reference, steps) {
  if (!steps.length) throw new TypeError('Inclua ao menos uma etapa para comparar.')
  const seen = new Set()
  for (const step of steps) {
    if (seen.has(step.name))
      throw new TypeError('Use nomes de etapa diferentes. Repetido ' + step.name)
    seen.add(step.name)
  }
  const first = steps.find((s) => s.issues.length)?.name ?? null
  return { version: 1, ok: first === null, first, count: reference.size, steps }
}

export function audit({ initial, steps }) {
  const reference = index(initial, true)
  if (!Array.isArray(steps)) throw new TypeError('Informe uma lista de etapas em steps.')
  return summary(
    reference,
    Array.from(steps, (step) => inspect(reference, step)),
  )
}

// Each adapter receives the previous output. Capture the evidence before the next call.
export async function trace(initial, stages) {
  const reference = index(initial, true)
  if (!Array.isArray(stages) || !stages.length) throw new TypeError('Inclua ao menos um adaptador.')
  const names = new Set()
  for (const s of stages) {
    const name = nameOf(s?.name)
    if (names.has(name) || typeof s.run !== 'function')
      throw new TypeError('Revise o adaptador ' + name)
    names.add(name)
  }
  let rows = initial.map(({ id, cnpj }) => ({ id, cnpj }))
  const steps = []
  for (const { name, run } of stages) {
    try {
      rows = await run(rows)
    } catch (error) {
      throw new Error('O adaptador falhou na etapa ' + name, { cause: error })
    }
    steps.push(inspect(reference, { name, rows }))
  }
  return summary(reference, steps)
}
