/** 全部日期按设备本地日历计算，格式 YYYY-MM-DD */
export function formatDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function today(now: Date = new Date()): string {
  return formatDate(now)
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d, 12, 0, 0, 0)
}

/** 在日期字符串上加减天数，跨月跨年安全 */
export function addDays(date: string, days: number): string {
  const d = parseDate(date)
  d.setDate(d.getDate() + days)
  return formatDate(d)
}

/** b - a 的自然日差值 */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86400000)
}

/** 到期判断：nextReviewDate 为空或 <= 今天 */
export function isDue(nextReviewDate: string | null, now: Date = new Date()): boolean {
  if (!nextReviewDate) return false
  return nextReviewDate <= today(now)
}

/** 复习间隔：第 1、2、3 次分别为 1、3、7 天，之后维持 7 天 */
export function reviewInterval(stage: number): number {
  if (stage <= 1) return 1
  if (stage === 2) return 3
  return 7
}

export function nextStage(stage: number): number {
  return Math.min(stage + 1, 4)
}
