export type Row = { id: string; cnpj: unknown }
export type Control = { id: string; cnpj: string }
export type Cause =
  | 'letters'
  | 'collision'
  | 'digits'
  | 'empty'
  | 'type'
  | 'zero'
  | 'case'
  | 'mask'
  | 'changed'
  | 'substitution'
  | 'missing'
  | 'extra'
export type Issue = { code: Cause; ids: string[] }
export type Report = {
  version: 1
  ok: boolean
  first: string | null
  count: number
  steps: { name: string; issues: Issue[] }[]
}
export function canonical(value: unknown): string | null
export function formatCnpj(value: string): string
export function checkDigits(base: string): string
export function samples(): Control[]
export function positionCases(): Control[]
export function audit(data: { initial: Control[]; steps: { name: string; rows: Row[] }[] }): Report
export function trace(
  initial: Control[],
  stages: { name: string; run(rows: Row[]): Row[] | Promise<Row[]> }[],
): Promise<Report>
export function formatReport(report: Report): string
