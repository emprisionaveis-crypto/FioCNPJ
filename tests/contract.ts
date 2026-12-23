import { canonical, samples, trace, formatReport, audit, positionCases } from '../src/index.js'
const report = await trace(samples(), [
  { name: 'edição', run: async (rows) => rows.map((r) => ({ id: r.id, cnpj: canonical(r.cnpj) })) },
])
formatReport(report)
audit({ initial: positionCases(), steps: [{ name: 'importar', rows: positionCases() }] })
