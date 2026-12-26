import { describe, expect, it } from 'vitest'
import {
  DEFAULT_RANKING_RULES,
  buildActiveRankingRules,
  buildStandings,
  type MatchRecord,
  type PlayerRecord,
} from '#shared/utils/ranking'

const players: PlayerRecord[] = [
  { id: 1, name: 'A', groups: ['G1'] },
  { id: 2, name: 'B', groups: ['G1'] },
  { id: 3, name: 'C', groups: ['G1'] },
]

const match = (id: number, p1_id: number, p2_id: number, s1: number, s2: number): MatchRecord => ({
  id,
  date: `2026-01-${String(id).padStart(2, '0')}`,
  group: 'G1',
  p1_id,
  p2_id,
  s1,
  s2,
})

describe('排名规则规范化', () => {
  it('去重、忽略无效项并补齐其余默认规则', () => {
    expect(buildActiveRankingRules(['wins', 'wins', 'bad', 'diff'] as never)).toEqual([
      'wins', 'diff', 'score', 'headToHead',
    ])
  })

  it('无有效规则时回退默认规则', () => {
    expect(buildActiveRankingRules([])).toEqual(DEFAULT_RANKING_RULES)
    expect(buildActiveRankingRules()).toEqual(DEFAULT_RANKING_RULES)
  })

  it('第一项始终保留，其余规则可停用', () => {
    expect(buildActiveRankingRules(['score', 'wins', 'diff'], { wins: false, headToHead: false })).toEqual([
      'score', 'diff',
    ])
  })
})

describe('积分榜计算', () => {
  it('无比赛时仍返回所有球员及完整零值统计', () => {
    const standings = buildStandings({ groups: ['G1'], players, matches: [] })
    expect(standings.G1).toHaveLength(3)
    expect(standings.G1?.[0]).toMatchObject({
      rank: 1,
      matches: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      score: 0,
      diff: 0,
    })
  })

  it('按总得分、胜场和净胜分排序', () => {
    const standings = buildStandings({
      groups: ['G1'],
      players,
      matches: [
        match(1, 1, 2, 3, 0),
        match(2, 1, 3, 3, 0),
        match(3, 2, 3, 2, 1),
      ],
    })
    const rows = standings.G1!
    expect(rows.map((row) => row.id)).toEqual([1, 2, 3])
    expect(rows.map((row) => row.score)).toEqual([6, 2, 1])
    expect(rows.map((row) => row.rank)).toEqual([1, 2, 3])
  })

  it('完全并列时共享名次并使用球员 ID 稳定排序', () => {
    const standings = buildStandings({
      groups: ['G1'],
      players: [players[1]!, players[0]!],
      matches: [match(1, 1, 2, 2, 2)],
      rankingRules: ['score', 'wins'],
    })
    expect(standings.G1?.map((row) => row.id)).toEqual([1, 2])
    expect(standings.G1?.map((row) => row.rank)).toEqual([1, 1])
    expect(standings.G1?.[0]).toMatchObject({ draws: 1, losses: 0 })
  })

  it('支持胜场优先并计算并列名次', () => {
    const standings = buildStandings({
      groups: ['G1'],
      players,
      matches: [match(1, 1, 2, 3, 0), match(2, 2, 3, 3, 0)],
      rankingRules: ['wins'],
    })
    expect(standings.G1?.map((row) => row.id)).toEqual([1, 2, 3])
    expect(standings.G1?.map((row) => row.rank)).toEqual([1, 2, 3])
  })

  it('多组别球员分别进入对应榜单，未知组别比赛被忽略', () => {
    const multiPlayers: PlayerRecord[] = [
      { id: 1, name: 'A', groups: ['G1', 'G2'] },
      { id: 2, name: 'B', groups: ['G1'] },
      { id: 3, name: 'C', groups: ['G2'] },
    ]
    const standings = buildStandings({
      groups: ['G1', 'G2', 'G3'],
      players: multiPlayers,
      matches: [
        { ...match(1, 1, 2, 3, 0), group: 'G1' },
        { ...match(2, 1, 3, 0, 3), group: 'G2' },
        { ...match(3, 1, 2, 3, 0), group: 'UNKNOWN' },
      ],
    })
    expect(Object.keys(standings)).toEqual(['G1', 'G2', 'G3'])
    expect(standings.G1?.[0]).toMatchObject({ id: 1, matches: 1, wins: 1 })
    expect(standings.G2?.find((row) => row.id === 1)).toMatchObject({ matches: 1, losses: 1 })
    expect(standings.G3).toEqual([])
  })

  it('正确累计胜平负和净胜分', () => {
    const standings = buildStandings({
      groups: ['G1'],
      players,
      matches: [match(1, 1, 2, 3, 1), match(2, 1, 3, 2, 2), match(3, 2, 3, 0, 2)],
    })
    expect(standings.G1?.find((row) => row.id === 1)).toMatchObject({ matches: 2, wins: 1, draws: 1, losses: 0, diff: 2 })
    expect(standings.G1?.find((row) => row.id === 2)).toMatchObject({ matches: 2, wins: 0, draws: 0, losses: 2, diff: -4 })
  })
})
