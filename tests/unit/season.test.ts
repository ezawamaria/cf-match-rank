import { describe, expect, it } from 'vitest'
import {
  applySeasonFilter,
  normalizeSeasonSettings,
  type MatchRecord,
  type SeasonSettings,
} from '#shared/utils/season'

const toUtcYmd = (date: Date) => date.toISOString().slice(0, 10)
const offsetDate = (days: number) => {
  const now = new Date()
  const utcDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return toUtcYmd(new Date(utcDay + days * 86_400_000))
}
const record = (date: string): MatchRecord => ({ id: 1, date, group: 'G', p1_id: 1, p2_id: 2, s1: 0, s2: 0 })
const dates = (matches: MatchRecord[]) => matches.map((item) => item.date)

describe('赛季配置规范化', () => {
  it('关闭赛季和未知模式均回退为关闭', () => {
    expect(normalizeSeasonSettings(null).mode).toBe('off')
    expect(normalizeSeasonSettings({ mode: 'bad' } as never).mode).toBe('off')
  })

  it('最近 N 天限制在 1 到 3650', () => {
    expect(normalizeSeasonSettings({ mode: 'recentDays', recentDays: 0 }).recentDays).toBe(1)
    expect(normalizeSeasonSettings({ mode: 'recentDays', recentDays: 9999 }).recentDays).toBe(3650)
    expect(normalizeSeasonSettings({ mode: 'recentDays', recentDays: Number.NaN }).recentDays).toBe(30)
  })

  it('清理非法日期', () => {
    const normalized = normalizeSeasonSettings({ mode: 'dateRange', startDate: '2026-02-30', endDate: 'bad' })
    expect(normalized.startDate).toBe('')
    expect(normalized.endDate).toBe('')
  })
})

describe('赛季比赛过滤', () => {
  it('关闭时保留原数组引用', () => {
    const matches = [record('2026-01-01')]
    expect(applySeasonFilter(matches, { mode: 'off', startDate: '', endDate: '', recentDays: 30 })).toBe(matches)
  })

  it('日期范围包含起止日期', () => {
    const settings: SeasonSettings = { mode: 'dateRange', startDate: '2026-01-02', endDate: '2026-01-04', recentDays: 30 }
    const matches = ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04', '2026-01-05'].map(record)
    expect(dates(applySeasonFilter(matches, settings))).toEqual(['2026-01-02', '2026-01-03', '2026-01-04'])
  })

  it('反向日期范围不会意外返回比赛', () => {
    const settings: SeasonSettings = { mode: 'dateRange', startDate: '2026-02-01', endDate: '2026-01-01', recentDays: 30 }
    expect(applySeasonFilter([record('2026-01-15')], settings)).toEqual([])
  })

  it('支持只设置开始日期或结束日期的两种模式', () => {
    const matches = ['2026-01-01', '2026-01-02', '2026-01-03'].map(record)
    expect(dates(applySeasonFilter(matches, { mode: 'singleDateAfter', startDate: '2026-01-02' }))).toEqual(['2026-01-02', '2026-01-03'])
    expect(dates(applySeasonFilter(matches, { mode: 'singleDateBefore', endDate: '2026-01-02' }))).toEqual(['2026-01-01', '2026-01-02'])
  })

  it('最近 N 天包含今天及 N-1 天前，排除更早和更晚日期', () => {
    const matches = [-3, -2, -1, 0, 1].map((day) => record(offsetDate(day)))
    const result = applySeasonFilter(matches, { mode: 'recentDays', startDate: '', endDate: '', recentDays: 3 })
    expect(dates(result)).toEqual([offsetDate(-2), offsetDate(-1), offsetDate(0)])
  })

  it('启用完整日期范围时排除无效日期', () => {
    const settings: SeasonSettings = { mode: 'dateRange', startDate: '2026-01-01', endDate: '2026-12-31', recentDays: 30 }
    expect(applySeasonFilter([record('not-a-date')], settings)).toEqual([])
  })
})
