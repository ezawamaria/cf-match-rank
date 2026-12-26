# 🎾 TennisRank Edge

基于 **Nuxt 4 + Cloudflare Workers + D1** 的网球积分排名系统。前台数据公开免登录，后台保留单一管理员口令，支持球员、组别、比赛、排行榜规则、赛季过滤和网站设置管理。

## 技术栈

- **应用**：Nuxt 4、Vue 3、TypeScript
- **服务端**：Nitro `cloudflare_module`、H3
- **托管**：Cloudflare Workers Static Assets
- **数据库**：Cloudflare D1 + Drizzle ORM
- **UI**：Tailwind CSS 4、`@lucide/vue`
- **日期组件**：flatpickr 本地依赖，无运行时 CDN
- **测试**：Vitest + Wrangler 本地 Workers/D1 集成测试

## 功能与兼容约定

- 保留 `/`、`/player/[id]`、`/admin` 及全部原后台页面。
- 保留原 `/api/*` 路径、FormData 字段、响应结构和 `auth` Cookie。
- 保留现有积分、胜平负、净胜分、相互战绩排序逻辑。
- 保留标题、公告、背景图 URL、favicon、排行榜规则和赛季设置。
- 使用原 D1 时，数据库名与绑定分别为 `tennis-rank-db`、`DB`，不需要迁出或重建数据。

完整实施和校验方案见 [`docs/REFACTOR_PLAN.md`](docs/REFACTOR_PLAN.md)。

## 本地开发

要求 Node.js 24（其他版本需满足 `package.json` 的 `engines`）。

```bash
npm ci
cp .env.example .env
cp .dev.vars.example .dev.vars
```

在 `.env` 中设置 D1 Database ID。仅做本地开发时可使用任意格式正确的 UUID；远程操作必须使用真实 ID。在 `.dev.vars` 中设置本地 `ADMIN_PASSWORD`。

初始化本地 D1 并启动开发服务：

```bash
npm run db:migrate:local
npm run dev
```

以真实 Workers 构建产物预览：

```bash
npm run build
npm run preview
```

## 测试

```bash
# 类型检查
npm run typecheck

# 排名与赛季单元测试
npm run test:unit

# 生产构建 + 临时本地 D1 + 真实 Workers 业务回归
npm run test:workers
```

集成测试只使用 `.wrangler/integration` 下的本地模拟 D1，不连接远程数据库，也不需要 Cloudflare 登录。它会验证 SSR、空库初始化、鉴权、球员/组别/比赛增删改、排行榜、网站与规则设置、CSV 导出和删除一致性。

## 通过 GitHub 部署到 Cloudflare Workers

### 1. 创建 Workers 项目并连接仓库

在 Cloudflare Dashboard 的 **Workers & Pages → Create application → Workers → Import a repository** 中选择本仓库。

构建设置：

- **Node version**：`24`
- **Build command**：`npm ci && npm run build`
- **Deploy command**：`npx wrangler --cwd .output deploy`

Nuxt 会在 `.output/server/wrangler.json` 生成最终 Worker 入口与静态资源配置，Wrangler 自动合并根目录 `wrangler.jsonc` 中的 D1 绑定。

### 2. 配置变量与 Secret

在 Workers 的构建设置和环境变量中配置：

| 名称 | 类型 | 值 |
| --- | --- | --- |
| `NODE_VERSION` | 构建变量 | `24` |
| `CLOUDFLARE_D1_DATABASE_ID` | 构建/部署变量 | 原 `tennis-rank-db` 的 Database ID |
| `ADMIN_PASSWORD` | Runtime Secret | 原后台管理员口令 |

实际数据库 ID 和密码不得提交到 Git。根目录 `wrangler.jsonc` 通过 `${CLOUDFLARE_D1_DATABASE_ID}` 读取数据库 ID。

### 3. 预览并切换域名

先使用 Preview URL 或 `workers.dev` 验证前台、API 和后台。确认数据读取正常后，再把原域名绑定到新 Workers。

**原 D1 已有数据时不要重新初始化，也不需要执行本仓库的初始化迁移。** `migrations/0001_initial_schema.sql` 用于本地测试或全新数据库。只有确认线上结构后，才可手工执行远程迁移：

```bash
npm run db:migrate:remote
```

### 4. 命令行部署（可选）

```bash
export CLOUDFLARE_D1_DATABASE_ID="原 D1 Database ID"
npx wrangler login
npm run deploy
```

## 常用脚本

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | Nuxt 开发服务 |
| `npm run build` | Workers 生产构建 |
| `npm run preview` | 本地运行 Workers 构建产物 |
| `npm run deploy` | 构建并部署 Workers |
| `npm run typecheck` | Nuxt/Vue/服务端类型检查 |
| `npm run test:unit` | 单元测试 |
| `npm run test:workers` | Workers + 本地 D1 集成测试 |
| `npm run db:generate` | 根据 Drizzle Schema 生成新的 SQL 草案 |
| `npm run db:migrate:local` | 应用本地初始化/迁移 |
| `npm run cf-typegen` | 生成 Cloudflare 绑定类型 |

## 目录结构

```text
app/                    # Nuxt 4 应用、页面、组件和样式
server/api/             # 公开与后台 API
server/utils/           # 鉴权、D1、应用状态
shared/                 # Drizzle Schema、排名与赛季共享逻辑
migrations/             # 本地/新库初始化 SQL
tests/unit/             # 纯逻辑单元测试
tests/workers/          # 真实 Workers 集成测试
wrangler.jsonc          # Workers 与 D1 配置
```
