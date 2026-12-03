import type { ActionContext, ActionEffect, EntryRow } from '@/data/types'
import {
  MAINTENANCE_STATUS_ORDER,
  MULCH_CONFIRM_ACTION,
  MULCH_FLOW_ACTIONS,
  maintenanceActions,
  maintenanceActionRules,
  maintenanceSnapshot,
  maintenanceValidate,
  mulchActionEffect,
} from './maintenance'

export const MODULE = 'mulch'
export const ENTITY = '覆根记录'
export const NAME = '覆根记录'
export const OPERATION_TERM = MULCH_CONFIRM_ACTION
export const FIELDS = ["覆根日期", "覆盖材料", "覆盖厚度", "覆盖面积", "关联桩号", "每平方米用量", "原桩回执", "领取情况", "采用凭据", "实铺情况", "换料情况", "联合维护", "登记编号", "负责人", "附注"]
export const REQUIRED_FIELDS = ["覆根日期", "覆盖材料", "覆盖厚度"]
export const STATUS_ORDER = MAINTENANCE_STATUS_ORDER
export const ACTION_RULES: Record<string, string> = maintenanceActionRules(
  MULCH_CONFIRM_ACTION,
  MULCH_FLOW_ACTIONS,
)
export const ACTIONS = maintenanceActions(MULCH_CONFIRM_ACTION, MULCH_FLOW_ACTIONS)

export const validate = maintenanceValidate(REQUIRED_FIELDS)

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

/** 现场确认规则集中在共用业务约定里，本模块只把动作与上下文接上。 */
export function actionEffect(
  action: string,
  row: EntryRow,
  ctx: ActionContext,
): ActionEffect | undefined {
  return mulchActionEffect(action, row, ctx)
}

export function domainSnapshot(rows: EntryRow[]) {
  return maintenanceSnapshot(MODULE, ENTITY, rows)
}
