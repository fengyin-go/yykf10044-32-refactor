/** 工作台的记录、分页结果与操作回执。 */

export type EntryRow = {
  id: number
  status: string
  pending: boolean
  abnormal: boolean
  [field: string]: string | number | boolean
}

export type ModuleMeta = {
  key: string
  name: string
  entity: string
  desc: string
  fields: string[]
  statuses: string[]
  actions: string[]
  actionTargets: Record<string, string>
  hold?: { action: string; source: string; match_field: string; source_status: string; message: string } | null
  metrics: string[]
}

export type PageResult = {
  items: EntryRow[]
  total: number
  page: number
  size: number
}

export type ActionResult = {
  ok: boolean
  message: string
}

/** 动作执行时由服务提供的现场上下文：只读各模块记录与当天日期。 */
export type ActionContext = {
  today: string
  allRows: (key: string) => EntryRow[]
}

/** 动作的现场确认结果：patch 为需要并入记录的字段。 */
export type ActionEffect =
  | { ok: true; patch?: Record<string, string> }
  | { ok: false; message: string }

export type OverviewResult = {
  cards: { label: string; value: number }[]
  modules: { name: string; created: number; pending: number; abnormal: number }[]
}
