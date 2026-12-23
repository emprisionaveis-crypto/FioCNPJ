#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { trace, samples, positionCases, formatReport, canonical, audit } from '../src/index.js'

const help = `FioCNPJ 0.1.0

  fiocnpj demo                Testa uma edição que apaga letras
  fiocnpj demo --corrigido    Repete a edição preservando o texto
  fiocnpj casos               Imprime seis registros de teste em JSON
  fiocnpj matriz              Gera 312 casos, uma letra por posição
  fiocnpj verificar ARQUIVO   Compara as etapas salvas em JSON

Use - para ler a entrada padrão. Acrescente --json para processar o relatório.
Saídas  0 preservado   1 divergência   2 entrada ou execução inválida`

async function run(args) {
  const flags = args.filter((s) => s.startsWith('--'))
  const [action, file, ...extra] = args.filter((s) => !s.startsWith('--'))
  if (flags.includes('--help') || action === '-h' || !args.length) {
    console.log(help)
    return 0
  }
  if (flags.includes('--version')) {
    console.log('0.1.0')
    return 0
  }
  if (
    flags.some((f) => f !== '--json' && !(action === 'demo' && f === '--corrigido')) ||
    extra.length ||
    (action !== 'verificar' && file !== undefined)
  )
    throw new Error(help)
  if (action === 'casos') {
    console.log(JSON.stringify(samples(), null, 2))
    return 0
  }
  if (action === 'matriz') {
    console.log(JSON.stringify(positionCases(), null, 2))
    return 0
  }
  let report
  if (action === 'demo') {
    const fix = flags.includes('--corrigido')
    report = await trace(samples(), [
      { name: 'cadastro', run: (rows) => rows.map((r) => ({ ...r, cnpj: canonical(r.cnpj) })) },
      {
        name: 'edição',
        run: (rows) => rows.map((r) => ({ ...r, cnpj: fix ? r.cnpj : r.cnpj.replace(/\D/g, '') })),
      },
      { name: 'JSON', run: (rows) => JSON.parse(JSON.stringify(rows)) },
    ])
  } else if (action === 'verificar' && file) {
    const text = readFileSync(file === '-' ? 0 : file, 'utf8').replace(/^\uFEFF/, '')
    let doc
    try {
      doc = JSON.parse(text)
    } catch {
      throw new Error('O arquivo precisa conter JSON válido.')
    }
    report = audit(doc ?? {})
  } else throw new Error(help)
  console.log(flags.includes('--json') ? JSON.stringify(report, null, 2) : formatReport(report))
  return report.ok ? 0 : 1
}

try {
  process.exitCode = await run(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
