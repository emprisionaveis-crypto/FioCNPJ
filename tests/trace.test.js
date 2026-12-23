import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { audit, trace, samples, canonical, formatReport } from '../src/index.js'

const reference = samples().slice(0, 2)
const snapshot = (rows) => ({ name: 'edição', rows })
const run = (rows) => audit({ initial: reference, steps: [snapshot(rows)] })
const damaged = reference.map((r) => ({ ...r, cnpj: r.cnpj.replace(/\D/g, '') }))
test('ignora reordenação e aceita troca de máscara', () => {
  const result = run(reference.map((r) => ({ id: r.id, cnpj: canonical(r.cnpj) })).reverse())
  assert.equal(result.ok, true)
  assert.equal(result.first, null)
})
test('aponta a primeira etapa mesmo se outra recuperar o dado', async () => {
  const report = await trace(reference, [
    { name: 'inserir', run: (r) => r },
    {
      name: 'mudar',
      run: async (rows) => {
        for (const r of rows) r.cnpj = r.cnpj.replace(/\D/g, '')
        return rows
      },
    },
    { name: 'reparar', run: () => reference },
  ])
  assert.equal(report.first, 'mudar')
  assert.equal(report.steps[2].issues.length, 0)
  assert.equal(reference[0].cnpj, '12.ABC.345/01DE-35')
  assert.deepEqual(
    report.steps[1].issues.map((i) => i.code),
    ['letters', 'letters', 'collision'],
  )
})
test('não considera colisão uma repetição já presente na entrada', () => {
  const rows = [reference[0], { id: 'repetido', cnpj: reference[0].cnpj }]
  assert.ok(audit({ initial: rows, steps: [snapshot(rows)] }).ok)
})
test('detecta trocas mesmo com dois CNPJs válidos', () => {
  const swapped = reference.map((r, i) => ({ id: r.id, cnpj: reference[1 - i].cnpj }))
  assert.deepEqual(
    run(swapped).steps[0].issues.map((i) => i.code),
    ['substitution', 'substitution'],
  )
})
test('distingue zeros perdidos e mudança de tipo', () => {
  const initial = [samples()[3]]
  for (const [value, code] of [
    ['345678000106', 'zero'],
    [345678000106, 'type'],
    ['', 'empty'],
  ]) {
    const r = audit({ initial, steps: [snapshot([{ id: initial[0].id, cnpj: value }])] })
    assert.equal(r.steps[0].issues[0].code, code)
  }
})
test('detecta alteração no DV, caixa, máscara e símbolos', () => {
  for (const [value, code] of [
    ['12ABC34501DE36', 'digits'],
    ['12abc34501de35', 'case'],
    ['12A.BC.345/01DE-35', 'mask'],
    ['?', 'changed'],
  ]) {
    const r = run([{ id: reference[0].id, cnpj: value }, reference[1]])
    assert.equal(r.steps[0].issues[0].code, code)
  }
})
test('distingue um registro ausente de um campo nulo', () => {
  const r = run([
    { id: 'alfa-b', cnpj: null },
    { id: 'outro', cnpj: null },
  ])
  assert.deepEqual(
    r.steps[0].issues.map((i) => i.code),
    ['missing', 'empty', 'extra'],
  )
})
test('não imprime valores de campos no relatório', () => {
  const r = run(damaged)
  for (const text of [formatReport(r), JSON.stringify(r)]) {
    assert.doesNotMatch(text, /123450135|ABC345|12\.ABC/)
  }
})
test('identificadores duplicados, controle inválido e etapas ausentes falham', () => {
  assert.throws(() => run([reference[0], reference[0]]))
  assert.throws(() => audit({ initial: damaged, steps: [snapshot(reference)] }))
  assert.throws(() => audit({ initial: reference, steps: [] }))
  assert.throws(() =>
    audit({ initial: reference, steps: [snapshot(reference), snapshot(damaged)] }),
  )
  assert.throws(() => run([{ id: '\n', cnpj: 'x' }]))
})
test('erros do adaptador preservam a causa, sem expor o valor no texto curto', async () => {
  const fault = Error('123450135')
  const attempt = trace(reference, [
    {
      name: 'salvar',
      run() {
        throw fault
      },
    },
  ])
  await assert.rejects(
    attempt,
    (err) => err.cause === fault && !err.message.includes(fault.message),
  )
})
test('valida nomes antes de rodar o primeiro adaptador', async () => {
  let calls = 0
  const stage = {
    name: 'dup',
    run: (r) => {
      calls++
      return r
    },
  }
  await assert.rejects(trace(reference, [stage, stage]))
  assert.equal(calls, 0)
})
const cli = fileURLToPath(new URL('../bin/fiocnpj.js', import.meta.url))
function invoke(args, input) {
  return spawnSync(process.execPath, [cli, ...args], { input, encoding: 'utf8' })
}
test('CLI usa saídas diferentes para falha, sucesso e entrada inválida', () => {
  const failure = invoke(['demo', '--json'])
  assert.equal(failure.status, 1)
  assert.equal(JSON.parse(failure.stdout).first, 'edição')
  assert.equal(invoke(['demo', '--corrigido']).status, 0)
  const invalid = invoke(['verificar', '-'], '123450135 ???')
  assert.equal(invalid.status, 2)
  assert.equal(invalid.stdout, '')
  assert.doesNotMatch(invalid.stderr, /123450135/)
})
test('CLI aceita UTF-8 com BOM e dados via stdin', () => {
  const input = JSON.stringify({ initial: reference, steps: [snapshot(reference)] })
  const result = invoke(['verificar', '-', '--json'], '\uFEFF' + input)
  assert.equal(result.status, 0)
  assert.ok(JSON.parse(result.stdout).ok)
})
