import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { canonical, formatCnpj, checkDigits, positionCases, samples } from '../src/index.js'

test('exemplo do manual e CNPJ numérico da FAQ', () => {
  assert.equal(checkDigits('12ABC34501DE'), '35')
  assert.equal(canonical('12.ABC.345/01DE-35'), '12ABC34501DE35')
  assert.equal(checkDigits('123456780001'), '95')
  assert.equal(formatCnpj('12345678000195'), '12.345.678/0001-95')
})
test('mesmo valor numérico depois de um filtro incorreto', () => {
  const [a, b] = samples().map((r) => r.cnpj)
  assert.notEqual(canonical(a), canonical(b))
  assert.equal(a.replace(/\D/g, ''), '123450135')
  assert.equal(b.replace(/\D/g, ''), '123450135')
})
test('preserva zeros, inclusive no DV', () => {
  const v = '00.345.678/0001-06'
  assert.equal(canonical(v), '00345678000106')
  assert.equal(formatCnpj(canonical(v)), v)
})
test('exemplos estáticos e API concordam', () => {
  assert.deepEqual(
    JSON.parse(readFileSync(new URL('../examples/casos.json', import.meta.url))),
    samples(),
  )
  assert.equal(new Set(samples().map((r) => canonical(r.cnpj))).size, 6)
})
test('rejeita caracteres fora do padrão, DVs ruins e pontuação fora do lugar', () => {
  for (const value of [
    '00000000000000',
    '1234567800019',
    '12ABC34501DE3Z',
    '12ABC34501DE36',
    '12abc34501de35',
    '12ABC34501DE35\n',
    '12ABC34501DE35 ',
    '12ABC3４501DE35',
    '12A.BC.345/01DE-35',
    ' 12.ABC.345/01DE-35',
    12345678000195,
    null,
    {},
    undefined,
  ]) {
    assert.equal(canonical(value), null)
  }
  assert.throws(() => checkDigits('á23456780001'))
  assert.throws(() => formatCnpj(''))
})
test('312 vetores conferidos com duas listas fixas de pesos e DVs negativos', () => {
  const vector = positionCases()
  assert.equal(vector.length, 312)
  assert.equal(new Set(vector.map((r) => r.cnpj)).size, 312)
  function dv(t, w) {
    const sum = w.reduce((n, weight, i) => n + weight * (t.charCodeAt(i) - 48), 0)
    return String(((11 - (sum % 11)) % 11) % 10)
  }
  for (const { cnpj } of vector) {
    const base = cnpj.slice(0, 12)
    const a = dv(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
    const b = dv(base + a, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
    assert.equal(cnpj, base + a + b)
    assert.equal(canonical(formatCnpj(cnpj)), cnpj)
    assert.equal(canonical(base + a + ((Number(b) + 1) % 10)), null)
    assert.equal(canonical(base + ((Number(a) + 1) % 10) + b), null)
  }
})
