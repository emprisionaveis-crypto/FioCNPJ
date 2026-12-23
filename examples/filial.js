import { positionCases, trace } from '../src/index.js'

// Um filtro legado só aceita números nas posições 9 a 12.
const report = await trace(positionCases(), [
  {
    name: 'campo filial',
    run: (rows) => rows.filter((r) => /^\d{4}$/.test(r.cnpj.slice(8, 12))),
  },
])
const lost = report.steps[0].issues.filter((i) => i.code === 'missing')
const positions = [...new Set(lost.map((i) => Number(i.ids[0].slice(1, 3))))]
console.log(lost.length + ' de ' + report.count + ' registros recusados.')
console.log('Posições afetadas  ' + positions.join(', '))
if (lost.length !== 104) process.exitCode = 1
