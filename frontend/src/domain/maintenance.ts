import type { ActionContext, ActionEffect, EntryRow } from '@/data/types'

/**
 * 维护记录共用业务约定。
 *
 * 支撑桩与覆根记录都属于「维护记录」，共用同一套状态流转、动作回执和统计口径；
 * 这一轮联合维护的现场确认规则（原桩回执、领料、采用、实铺与完结）也集中在这里。
 * 两个模块各自只保留自己的字段与实体名称，状态与动作不再各写一套。
 */

export const MAINTENANCE_STATUS_ORDER = ['草稿', '待确认', '已确认', '已撤回'] as const
export type MaintenanceStatus = (typeof MAINTENANCE_STATUS_ORDER)[number]

export const MAINTENANCE_SUBMIT_ACTION = '提交确认'
export const MAINTENANCE_WITHDRAW_ACTION = '撤回记录'
export const MAINTENANCE_CONFIRMED_STATUS = '已确认'
export const MAINTENANCE_WITHDRAWN_STATUS = '已撤回'
/** 联合维护的过程动作只更新现场字段，不改动记录既有的状态与待办口径。 */
export const MAINTENANCE_KEEP_STATUS = '*'

export const STAKE_CONFIRM_ACTION = '确认支撑桩'
export const MULCH_CONFIRM_ACTION = '确认覆根'

export const MULCH_CLAIM_ACTION = '领取'
export const MULCH_ADOPT_ACTION = '签采用'
export const MULCH_COUNTERSIGN_ACTION = '补签'
export const MULCH_LAY_ACTION = '登记实铺'
export const MULCH_EXCHANGE_ACTION = '换料'
export const MULCH_FINISH_ACTION = '完结'

/** 覆根记录在既有动作之后追加的联合维护动作。 */
export const MULCH_FLOW_ACTIONS = [
  MULCH_CLAIM_ACTION,
  MULCH_ADOPT_ACTION,
  MULCH_COUNTERSIGN_ACTION,
  MULCH_LAY_ACTION,
  MULCH_EXCHANGE_ACTION,
  MULCH_FINISH_ACTION,
] as const

// 覆根记录上承接原桩回执与现场过程的字段。
export const MULCH_LINK_FIELD = '关联桩号'
export const MULCH_USAGE_FIELD = '每平方米用量'
export const MULCH_THICKNESS_FIELD = '覆盖厚度'
export const MULCH_RECEIPT_FIELD = '原桩回执'
// 回执快照与时间戳只作内部留存，不出现在工作台字段里。
export const MULCH_RECEIPT_DATA_FIELD = '_receipt'
export const MULCH_CLAIM_FIELD = '领取情况'
export const MULCH_ADOPTION_FIELD = '采用凭据'
export const MULCH_LAY_FIELD = '实铺情况'
export const MULCH_EXCHANGE_FIELD = '换料情况'
export const MULCH_JOINT_FIELD = '联合维护'
export const MULCH_CLAIMED_AT_FIELD = '_claimedAt'
export const MULCH_LAID_AT_FIELD = '_laidAt'

// 支撑桩上记载原实测回执的字段。
export const STAKE_NO_FIELD = '桩体编号'
export const STAKE_REGISTRATION_FIELD = '登记编号'
export const STAKE_MEASURED_AT_FIELD = '实测时间'
export const STAKE_HANDLER_FIELD = '经手人'
export const STAKE_HANDLER_FALLBACK_FIELD = '负责人'
export const STAKE_LIMIT_FIELD = '每平方米限额'
export const STAKE_THICKNESS_LIMIT_FIELD = '厚度限额'

export type StakeReceipt = {
  stakeId: number
  stakeNo: string
  registration: string
  measuredAt: string
  handler: string
  limitPerM2: number | null
  thicknessLimitCm: number | null
}

export function maintenanceActions(
  confirmAction: string,
  extraActions: readonly string[] = [],
): string[] {
  return [confirmAction, MAINTENANCE_SUBMIT_ACTION, MAINTENANCE_WITHDRAW_ACTION, ...extraActions]
}

/** 统一的动作目标声明：已有动作保持原状态目标，联合维护动作保持当前状态。 */
export function maintenanceActionRules(
  confirmAction: string,
  extraActions: readonly string[] = [],
): Record<string, string> {
  const rules: Record<string, string> = {
    [confirmAction]: MAINTENANCE_CONFIRMED_STATUS,
    [MAINTENANCE_SUBMIT_ACTION]: '待确认',
    [MAINTENANCE_WITHDRAW_ACTION]: MAINTENANCE_WITHDRAWN_STATUS,
  }
  for (const action of extraActions) {
    rules[action] = MAINTENANCE_KEEP_STATUS
  }
  return rules
}

export function maintenanceValidate(requiredFields: readonly string[]) {
  return (values: Record<string, string>): string[] =>
    requiredFields.filter((field) => !values[field]?.trim())
}

export function maintenanceSnapshot(
  module: string,
  entity: string,
  rows: EntryRow[],
) {
  return {
    module,
    entity,
    artifact: `${entity}状态记录`,
    count: rows.length,
    abnormal: rows.filter((row) => row.abnormal).length,
    byStatus: Object.fromEntries(
      MAINTENANCE_STATUS_ORDER.map((status) => [
        status,
        rows.filter((row) => row.status === status).length,
      ]),
    ),
  }
}

function text(value: unknown): string {
  return value === null || value === undefined ? '' : String(value).trim()
}

/** 只接受以数字开头的现场量值，避免把示例文字误当成用量。 */
function numberOrNull(value: unknown): number | null {
  const raw = text(value)
  const matched = raw.match(/^(\d+(?:\.\d+)?)/)
  return matched ? Number(matched[1]) : null
}

function positiveId(value: unknown): number | null {
  const id = Number(value)
  return Number.isFinite(id) && id > 0 ? id : null
}

export function buildStakeReceipt(stake: EntryRow): StakeReceipt {
  return {
    stakeId: Number(stake.id),
    stakeNo: text(stake[STAKE_NO_FIELD]) || text(stake[STAKE_REGISTRATION_FIELD]) || String(stake.id),
    registration: text(stake[STAKE_REGISTRATION_FIELD]),
    measuredAt: text(stake[STAKE_MEASURED_AT_FIELD]),
    handler:
      text(stake[STAKE_HANDLER_FIELD]) || text(stake[STAKE_HANDLER_FALLBACK_FIELD]),
    limitPerM2: numberOrNull(stake[STAKE_LIMIT_FIELD]),
    thicknessLimitCm: numberOrNull(stake[STAKE_THICKNESS_LIMIT_FIELD]),
  }
}

export function formatReceipt(receipt: StakeReceipt): string {
  const limit =
    receipt.limitPerM2 === null ? '未记载' : `${receipt.limitPerM2} 公斤/平方米`
  const thickness =
    receipt.thicknessLimitCm === null ? '未记载' : `${receipt.thicknessLimitCm} 厘米`
  return [
    `桩 #${receipt.stakeId}（${receipt.stakeNo}）`,
    `实测 ${receipt.measuredAt || '未记载'}`,
    `经手人 ${receipt.handler || '未记载'}`,
    `用量 ≤ ${limit}`,
    `厚度 ≤ ${thickness}`,
  ].join('／')
}

export function readReceiptSnapshot(row: EntryRow): StakeReceipt | null {
  const raw = text(row[MULCH_RECEIPT_DATA_FIELD])
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<StakeReceipt>
    const stakeId = positiveId(parsed.stakeId)
    if (stakeId === null) return null
    return {
      stakeId,
      stakeNo: text(parsed.stakeNo),
      registration: text(parsed.registration),
      measuredAt: text(parsed.measuredAt),
      handler: text(parsed.handler),
      limitPerM2:
        parsed.limitPerM2 === null || parsed.limitPerM2 === undefined
          ? null
          : Number(parsed.limitPerM2),
      thicknessLimitCm:
        parsed.thicknessLimitCm === null || parsed.thicknessLimitCm === undefined
          ? null
          : Number(parsed.thicknessLimitCm),
    }
  } catch {
    return null
  }
}

export type ResolvedStake =
  | { ok: true; stake: EntryRow; receipt: StakeReceipt }
  | { ok: false; message: string }

/**
 * 按关联桩号找回本轮已确认的桩检查。
 * 支持桩体编号、登记编号或模块内编号；同号出现另一株时拒绝代用。
 */
export function resolveConfirmedStake(
  link: string,
  stakeRows: EntryRow[],
): ResolvedStake {
  const wanted = text(link)
  if (!wanted) {
    return { ok: false, message: '未填写关联桩号，不能接续联合维护' }
  }
  // 允许按「#1」「1」这类模块内编号写法指定桩，但仍只认一株。
  const bareId = wanted.replace(/^[#＃]/, '').trim()
  const matched = stakeRows.filter(
    (row) =>
      text(row[STAKE_NO_FIELD]) === wanted ||
      text(row[STAKE_REGISTRATION_FIELD]) === wanted ||
      String(row.id) === wanted ||
      (bareId !== '' && String(row.id) === bareId),
  )
  if (!matched.length) {
    return { ok: false, message: `没有找到关联桩号「${wanted}」的桩检查记录` }
  }
  const confirmed = matched.filter((row) => row.status === MAINTENANCE_CONFIRMED_STATUS)
  if (!confirmed.length) {
    return {
      ok: false,
      message: `关联桩号「${wanted}」的桩检查尚未确认，不能接续联合维护`,
    }
  }
  // 同号命中多株时无法确认是哪一株，不能拿另一株代用。
  if (confirmed.length > 1) {
    return { ok: false, message: '同号的另一株不能代用，请按桩体编号指定本轮桩' }
  }
  const stake = confirmed[0]
  return { ok: true, stake, receipt: buildStakeReceipt(stake) }
}

/**
 * 读取本次现场核对所用的原桩回执。
 * 已经落过回执的覆根记录直接沿用快照，原桩页退出后仍可核对实测时间、经手人与限额，
 * 也不会为了同一轮维护重新派桩检查。
 */
export function receiptForMulchRow(
  row: EntryRow,
  stakeRows: EntryRow[],
): { ok: true; receipt: StakeReceipt } | { ok: false; message: string } {
  const link = text(row[MULCH_LINK_FIELD])
  const snapshot = readReceiptSnapshot(row)
  if (snapshot && link) {
    return { ok: true, receipt: snapshot }
  }
  const resolved = resolveConfirmedStake(link, stakeRows)
  if (!resolved.ok) return resolved
  return { ok: true, receipt: resolved.receipt }
}

export function checkReceiptLimit(
  receipt: StakeReceipt,
  usage: number | null,
  thickness: number | null,
): string | null {
  if (usage === null) {
    return '缺少每平方米用量，无法核对原桩回执'
  }
  if (receipt.limitPerM2 === null) {
    return '原桩回执未记载用量限额，须实地复检'
  }
  if (usage > receipt.limitPerM2) {
    return `超出原桩回执所记载的用量限额（${receipt.limitPerM2} 公斤/平方米），须实地复检`
  }
  if (
    receipt.thicknessLimitCm !== null &&
    thickness !== null &&
    thickness > receipt.thicknessLimitCm
  ) {
    return `超出原桩回执所记载的厚度限额（${receipt.thicknessLimitCm} 厘米），须实地复检`
  }
  return null
}

export function hasClaimed(row: EntryRow): boolean {
  return text(row[MULCH_CLAIM_FIELD]).startsWith('已领料')
}

export function hasAdoption(row: EntryRow): boolean {
  return text(row[MULCH_ADOPTION_FIELD]).startsWith('已签采用')
}

export function hasLaid(row: EntryRow): boolean {
  return text(row[MULCH_LAY_FIELD]).startsWith('已实铺')
}

export function isJointClosed(row: EntryRow): boolean {
  return text(row[MULCH_JOINT_FIELD]).startsWith('已完结')
}

function fail(message: string): ActionEffect {
  return { ok: false, message }
}

function claimEffect(row: EntryRow, ctx: ActionContext): ActionEffect {
  if (hasClaimed(row)) {
    return fail('本轮已领取材料，不再重复发料')
  }
  const resolved = receiptForMulchRow(row, ctx.allRows('stake'))
  if (!resolved.ok) return fail(resolved.message)
  const usage = numberOrNull(row[MULCH_USAGE_FIELD])
  const thickness = numberOrNull(row[MULCH_THICKNESS_FIELD])
  const limitMessage = checkReceiptLimit(resolved.receipt, usage, thickness)
  if (limitMessage) return fail(limitMessage)
  const material = text(row['覆盖材料']) || '覆盖材料'
  const thicknessNote = thickness === null ? '' : `（厚 ${thickness} 厘米）`
  return {
    ok: true,
    patch: {
      [MULCH_RECEIPT_FIELD]: formatReceipt(resolved.receipt),
      [MULCH_RECEIPT_DATA_FIELD]: JSON.stringify(resolved.receipt),
      [MULCH_CLAIM_FIELD]: `已领料 ${material} ${usage} 公斤/平方米${thicknessNote}`,
      [MULCH_CLAIMED_AT_FIELD]: ctx.today,
    },
  }
}

function adoptEffect(row: EntryRow, ctx: ActionContext): ActionEffect {
  if (hasAdoption(row)) {
    return fail('已取得针对新料的采用凭据，无需重复签认')
  }
  const resolved = receiptForMulchRow(row, ctx.allRows('stake'))
  if (!resolved.ok) return fail(resolved.message)
  const usage = numberOrNull(row[MULCH_USAGE_FIELD])
  const thickness = numberOrNull(row[MULCH_THICKNESS_FIELD])
  const limitMessage = checkReceiptLimit(resolved.receipt, usage, thickness)
  if (limitMessage) return fail(limitMessage)
  const signer =
    text(row[STAKE_HANDLER_FALLBACK_FIELD]) || resolved.receipt.handler || '覆根端经手人'
  return {
    ok: true,
    patch: {
      [MULCH_RECEIPT_FIELD]: formatReceipt(resolved.receipt),
      [MULCH_RECEIPT_DATA_FIELD]: JSON.stringify(resolved.receipt),
      [MULCH_ADOPTION_FIELD]: `已签采用（覆根端核对原回执）／采用人：${signer}／依据：${formatReceipt(resolved.receipt)}`,
    },
  }
}

function countersignEffect(row: EntryRow, ctx: ActionContext): ActionEffect {
  if (!hasClaimed(row)) {
    return fail('尚未领取材料，不能补签采用')
  }
  if (hasAdoption(row)) {
    return fail('已取得针对新料的采用凭据，无需重复签认')
  }
  const resolved = receiptForMulchRow(row, ctx.allRows('stake'))
  if (!resolved.ok) return fail(resolved.message)
  const usage = numberOrNull(row[MULCH_USAGE_FIELD])
  const thickness = numberOrNull(row[MULCH_THICKNESS_FIELD])
  const limitMessage = checkReceiptLimit(resolved.receipt, usage, thickness)
  if (limitMessage) return fail(limitMessage)
  const signer = resolved.receipt.handler || '桩检负责人'
  return {
    ok: true,
    patch: {
      [MULCH_RECEIPT_FIELD]: formatReceipt(resolved.receipt),
      [MULCH_RECEIPT_DATA_FIELD]: JSON.stringify(resolved.receipt),
      [MULCH_ADOPTION_FIELD]: `已签采用（桩检负责人补签）／采用人：${signer}／依据：${formatReceipt(resolved.receipt)}`,
    },
  }
}

function layEffect(row: EntryRow, ctx: ActionContext): ActionEffect {
  if (hasLaid(row)) {
    return fail('本轮已登记实铺，不重复登记')
  }
  if (!hasClaimed(row)) {
    return fail('尚未领取实际交出的材料，不能登记实铺')
  }
  if (!hasAdoption(row)) {
    return fail('尚未取得针对新料的采用凭据，不能登记实铺')
  }
  const material = text(row['覆盖材料']) || '覆盖材料'
  const usage = numberOrNull(row[MULCH_USAGE_FIELD])
  const amount = usage === null ? '' : ` ${usage} 公斤/平方米`
  return {
    ok: true,
    patch: {
      [MULCH_LAY_FIELD]: `已实铺（${material}${amount}）`,
      [MULCH_LAID_AT_FIELD]: ctx.today,
    },
  }
}

function exchangeEffect(row: EntryRow, ctx: ActionContext): ActionEffect {
  if (text(row[MULCH_EXCHANGE_FIELD]).startsWith('已换料')) {
    return fail('本轮已办理换料，无需重复换料')
  }
  const resolved = receiptForMulchRow(row, ctx.allRows('stake'))
  if (!resolved.ok) return fail(resolved.message)
  const link = text(row[MULCH_LINK_FIELD])
  const old = ctx
    .allRows('mulch')
    .find((candidate) => {
      if (Number(candidate.id) === Number(row.id)) return false
      if (candidate.status !== MAINTENANCE_WITHDRAWN_STATUS) return false
      const candidateLink = text(candidate[MULCH_LINK_FIELD])
      if (link && candidateLink && candidateLink === link) return true
      return (
        !candidateLink && Number(candidate.id) === Number(resolved.receipt.stakeId)
      )
    })
  if (!old) {
    return fail('没有找到已退回的原覆根记录，不能办理换料')
  }
  return {
    ok: true,
    patch: {
      [MULCH_EXCHANGE_FIELD]: `已换料（承接原覆根 #${old.id} 退料）`,
    },
  }
}

function finishEffect(row: EntryRow, ctx: ActionContext): ActionEffect {
  if (isJointClosed(row)) {
    return fail('本轮联合维护已完结，无需重复完结')
  }
  if (row.status !== MAINTENANCE_CONFIRMED_STATUS) {
    return fail('新覆根尚未确认，不能完结联合维护')
  }
  if (!hasLaid(row)) {
    return fail('实际覆根尚未完成，不能完结联合维护')
  }
  if (!hasAdoption(row)) {
    return fail('尚未取得针对新料的采用凭据，不能完结联合维护')
  }
  const resolved = receiptForMulchRow(row, ctx.allRows('stake'))
  if (!resolved.ok) return fail(resolved.message)
  const stakeRows = ctx.allRows('stake')
  const stake =
    stakeRows.find((item) => Number(item.id) === resolved.receipt.stakeId) ??
    stakeRows.find(
      (item) =>
        text(item[STAKE_NO_FIELD]) === resolved.receipt.stakeNo ||
        text(item[STAKE_REGISTRATION_FIELD]) === resolved.receipt.registration,
    )
  if (!stake) {
    return fail('本轮桩检查记录已不可查，不能完结联合维护')
  }
  if (stake.status !== MAINTENANCE_CONFIRMED_STATUS) {
    return fail('本轮实际桩检查尚未确认，不能完结联合维护')
  }
  return {
    ok: true,
    patch: {
      [MULCH_JOINT_FIELD]: `已完结（支撑桩 #${stake.id}／覆根记录 #${row.id}）`,
    },
  }
}

/**
 * 覆根记录的动作效果。状态流转仍由服务统一落盘，这里只收拢现场确认规则。
 */
export function mulchActionEffect(
  action: string,
  row: EntryRow,
  ctx: ActionContext,
): ActionEffect | undefined {
  switch (action) {
    case MULCH_CLAIM_ACTION:
      return claimEffect(row, ctx)
    case MULCH_ADOPT_ACTION:
      return adoptEffect(row, ctx)
    case MULCH_COUNTERSIGN_ACTION:
      return countersignEffect(row, ctx)
    case MULCH_LAY_ACTION:
      return layEffect(row, ctx)
    case MULCH_EXCHANGE_ACTION:
      return exchangeEffect(row, ctx)
    case MULCH_FINISH_ACTION:
      return finishEffect(row, ctx)
    case MULCH_CONFIRM_ACTION:
      return confirmEffect(row)
    default:
      return undefined
  }
}

/**
 * 单独作业的覆根不受联合维护约束；填写了关联桩号的联合覆根，
 * 须先完成实际覆根并取得采用凭据，才可按既有动作确认。
 */
function confirmEffect(row: EntryRow): ActionEffect | undefined {
  if (!text(row[MULCH_LINK_FIELD])) return undefined
  if (!hasLaid(row)) {
    return fail('尚未完成实际覆根，不能确认覆根')
  }
  if (!hasAdoption(row)) {
    return fail('尚未取得针对新料的采用凭据，不能确认覆根')
  }
  return undefined
}
