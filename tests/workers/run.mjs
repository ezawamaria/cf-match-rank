import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'
import { rm } from 'node:fs/promises'
import path from 'node:path'

const root = fileURLToPath(new URL('../..', import.meta.url))
const persist = path.join(root, '.wrangler', 'integration')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx'
const password = 'workers-integration-password'
const env = { ...process.env }
delete env.ADMIN_PASSWORD
delete env.CLOUDFLARE_D1_DATABASE_ID

function run(command, args, runEnv = env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, env: runEnv, stdio: 'inherit' })
    child.once('error', reject)
    child.once('exit', (code) => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} 退出码 ${code}`)))
  })
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const socket = createServer()
    socket.once('error', reject)
    socket.listen(0, '127.0.0.1', () => {
      const address = socket.address()
      const port = typeof address === 'object' && address ? address.port : 0
      socket.close(() => resolve(port))
    })
  })
}

async function stopServer(child) {
  if (child.exitCode !== null || child.signalCode) return
  try {
    if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGTERM')
    else child.kill('SIGTERM')
  } catch {
    return
  }
  await Promise.race([
    new Promise((resolve) => child.once('exit', resolve)),
    new Promise((resolve) => setTimeout(resolve, 5000)),
  ])
  if (child.exitCode === null && !child.signalCode) {
    if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGKILL')
    else child.kill('SIGKILL')
  }
}

async function smoke(base) {
  let checks = 0
  const check = (value, message) => {
    assert.ok(value, message)
    checks += 1
  }
  const form = (values) => {
    const body = new FormData()
    for (const [key, value] of Object.entries(values)) body.append(key, String(value))
    return body
  }
  const post = (pathname, values, cookie = '') => fetch(`${base}${pathname}`, {
    method: 'POST',
    body: form(values),
    headers: cookie ? { Cookie: cookie } : undefined,
    redirect: 'manual',
  })

  const home = await fetch(`${base}/`)
  check(home.status === 200, '首页 SSR 应返回 200')
  check((await home.text()).includes('快乐网球积分赛'), '首页应包含默认站点标题')
  const playerPage = await fetch(`${base}/player/1`)
  check(playerPage.status === 200 && (await playerPage.text()).includes('喜羊羊'), '默认球员详情应可访问')
  const adminPage = await fetch(`${base}/admin`)
  check(adminPage.status === 200 && (await adminPage.text()).includes('管理登录'), '后台登录页应可访问')

  let response = await fetch(`${base}/api/data`)
  check(response.status === 200, '空库读取接口应返回 200')
  let state = await response.json()
  check(state.players.length === 3 && state.groups.length === 2, '空库应写入默认球员和组别')

  response = await post('/api/settings', { title: 'blocked' })
  const unauthorizedBody = await response.text()
  check(response.status === 401, `未登录写接口应返回 401，实际 ${response.status}: ${unauthorizedBody}`)
  response = await post('/api/login', { password: 'wrong-password' })
  check(response.status === 403, '错误管理员口令应返回 403')
  response = await post('/api/login', { password })
  check(response.status === 302, '正确管理员口令应跳转')
  const cookie = response.headers.get('set-cookie')?.split(';', 1)[0] || ''
  check(cookie.startsWith('auth='), '登录后应写入 auth Cookie')

  response = await post('/api/group/add', { name: 'Integration' }, cookie)
  check(response.status === 200, '应可新增组别')
  response = await post('/api/player/save', { name: 'Smoke A', groups: 'Integration' }, cookie)
  check(response.status === 200, '应可新增球员 A')
  response = await post('/api/player/save', { name: 'Smoke B', groups: 'Integration' }, cookie)
  check(response.status === 200, '应可新增球员 B')

  state = await (await fetch(`${base}/api/data`)).json()
  const playerA = state.players.find((player) => player.name === 'Smoke A')
  const playerB = state.players.find((player) => player.name === 'Smoke B')
  check(Boolean(playerA && playerB) && state.groups.includes('Integration'), '新组别和球员应持久化')

  response = await post('/api/match/save', {
    date: '2026-12-26', group: 'Integration', p1_id: playerA.id, p2_id: playerB.id, s1: 3, s2: 1,
  }, cookie)
  const matchSaveBody = await response.text()
  check(response.status === 200, `应可新增比赛，实际 ${response.status}: ${matchSaveBody}`)
  const rankingResponse = await fetch(`${base}/api/ranking`)
  const ranking = await rankingResponse.json()
  check(ranking.standings.Integration?.[0]?.name === 'Smoke A' && ranking.standings.Integration[0].score === 3, `排行榜应反映新增比赛：${JSON.stringify(ranking)}`)

  response = await post('/api/settings', {
    title: 'Workers 集成测试', notice: 'local-only', background: 'https://example.com/bg.jpg', favicon: 'https://example.com/favicon.svg',
  }, cookie)
  check(response.status === 200, '应可保存网站设置')
  response = await post('/api/rules', {
    rankingRules: JSON.stringify(['score', 'wins', 'diff', 'headToHead']),
    rankingRuleEnabled: JSON.stringify({ score: true, wins: true, diff: true, headToHead: true }),
    seasonSettings: JSON.stringify({ mode: 'off', startDate: '', endDate: '', recentDays: 30 }),
  }, cookie)
  check(response.status === 200, '应可保存排行榜与赛季规则')

  state = await (await fetch(`${base}/api/data`)).json()
  const savedMatch = state.matches.find((item) => item.group === 'Integration')
  check(state.settings.title === 'Workers 集成测试' && state.settings.background.includes('example.com'), '网站设置应持久化')
  check(Boolean(savedMatch), '比赛应出现在完整数据快照')

  response = await fetch(`${base}/api/match/export`, { headers: { Cookie: cookie } })
  const csv = await response.text()
  check(response.status === 200 && response.headers.get('content-type')?.includes('text/csv'), 'CSV 导出应返回正确类型')
  check(csv.includes('Smoke A') && csv.includes('Smoke B'), 'CSV 应包含新增比赛双方')

  response = await post('/api/match/delete', { id: savedMatch.id }, cookie)
  check(response.status === 200, '应可删除比赛')
  response = await post('/api/player/delete', { id: playerA.id }, cookie)
  check(response.status === 200, '应可删除球员 A')
  response = await post('/api/player/delete', { id: playerB.id }, cookie)
  check(response.status === 200, '应可删除球员 B')
  response = await post('/api/group/delete', { name: 'Integration' }, cookie)
  check(response.status === 200, '应可删除组别')

  state = await (await fetch(`${base}/api/data`)).json()
  check(!state.matches.some((item) => item.group === 'Integration'), '删除后不应残留集成测试比赛')
  check(!state.players.some((item) => item.name.startsWith('Smoke ')) && !state.groups.includes('Integration'), '删除后不应残留测试球员和组别')
  console.log(`Workers 集成测试：${checks} 项检查全部通过`)
}

if (!process.env.WORKERS_SKIP_BUILD) await run(npm, ['run', 'build'])
await rm(persist, { recursive: true, force: true })
await run(npx, [
  'wrangler', 'd1', 'migrations', 'apply', 'cf-match-rank-local', '--local',
  '--config', 'tests/workers/wrangler.local.jsonc', '--persist-to', persist, '--force',
])

const port = await freePort()
const server = spawn(npx, [
  'wrangler', 'dev', '--config', 'tests/workers/wrangler.local.jsonc',
  '--ip', '127.0.0.1', '--port', String(port), '--persist-to', persist,
  '--var', `ADMIN_PASSWORD:${password}`,
], { cwd: root, env: { ...env, ADMIN_PASSWORD: password }, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' })
let serverOutput = ''
server.stdout.on('data', (chunk) => { serverOutput += chunk.toString() })
server.stderr.on('data', (chunk) => { serverOutput += chunk.toString() })

try {
  const base = `http://127.0.0.1:${port}`
  const deadline = Date.now() + 90_000
  let ready = false
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Wrangler dev 提前退出\n${serverOutput}`)
    try {
      const response = await fetch(`${base}/api/data`)
      if (response.ok) {
        ready = true
        break
      }
    } catch {
      // 服务尚未监听，继续等待。
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  if (!ready) throw new Error(`等待 Workers 服务超时\n${serverOutput}`)
  await smoke(base)
} catch (error) {
  console.error(serverOutput)
  throw error
} finally {
  await stopServer(server)
}
