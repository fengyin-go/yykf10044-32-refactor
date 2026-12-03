import type { EntryRow } from '@/data/types'
import {
  MAINTENANCE_STATUS_ORDER,
  STAKE_CONFIRM_ACTION,
  maintenanceActions,
  maintenanceActionRules,
  maintenanceSnapshot,
  maintenanceValidate,
} from './maintenance'

export const MODULE = 'stake'
export const ENTITY = '支撑桩'
export const NAME = '支撑桩'
export const OPERATION_TERM = STAKE_CONFIRM_ACTION
export const FIELDS = ["桩体编号", "安装日期", "桩体材质", "是否需要更换", "实测时间", "经手人", "每平方米限额", "厚度限额", "登记编号", "负责人", "附注"]
export const REQUIRED_FIELDS = ["桩体编号", "安装日期", "桩体材质"]
export const STATUS_ORDER = MAINTENANCE_STATUS_ORDER
export const ACTION_RULES: Record<string, string> = maintenanceActionRules(STAKE_CONFIRM_ACTION)
export const ACTIONS = maintenanceActions(STAKE_CONFIRM_ACTION)

export const validate = maintenanceValidate(REQUIRED_FIELDS)

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  return maintenanceSnapshot(MODULE, ENTITY, rows)
}
