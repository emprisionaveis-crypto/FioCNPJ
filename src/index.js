export { canonical, checkDigits, formatCnpj, samples, positionCases } from './cnpj.js'
export { audit, trace } from './audit.js'

const messages = {
  letters: 'As letras sumiram. Verifique filtros que mantêm só números.',
  collision: 'CNPJs distintos chegaram ao mesmo valor.',
  digits: 'Os dígitos verificadores mudaram.',
  empty: 'O campo chegou vazio.',
  type: 'O campo deixou de ser texto. Confira o tipo usado no banco e no JSON.',
  zero: 'O valor perdeu zeros à esquerda.',
  case: 'Há letras minúsculas no campo.',
  mask: 'A pontuação saiu do padrão.',
  changed: 'O valor mudou ou o formato ficou inválido.',
  substitution: 'Outro CNPJ com dígitos válidos ocupou este registro.',
  missing: 'O registro não chegou a esta etapa.',
  extra: 'O registro apareceu depois da entrada.',
}

export function formatReport(report) {
  const lines = [
    report.ok ? 'Todos os CNPJs foram preservados.' : 'Primeira alteração em ' + report.first + '.',
  ]
  lines.push(report.count + ' registros de controle')
  for (const { name, issues } of report.steps) {
    lines.push('  ' + name + (issues.length ? '' : '  OK'))
    for (const issue of issues)
      lines.push('    ' + issue.ids.join(', ') + '  ' + messages[issue.code])
  }
  return lines.join('\n')
}
