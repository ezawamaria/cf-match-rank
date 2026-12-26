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
- 生产环境只约定 D1 绑定名 `DB`，可在 Cloudflare 后台选择原数据库或新数据库，不在仓库中保存数据库名称或 ID。
- 使用原 D1 时不需要迁出、重建或重新初始化数据。

完整实施和校验方案见 [`docs/REFACTOR_PLAN.md`](docs/REFACTOR_PLAN.md)。

## D1 绑定方式

根目录 `wrangler.jsonc` 仅声明：

```json
{
  "d1_databases": [{ "binding": "DB" }]
}
```

Cloudflare 会在后续部署中继承 Worker 已有的 `DB` 绑定，因此可直接在后台切换所连接的数据库，无需修改代码或配置环境变量。全新 Worker 如果尚未绑定 D1，当前 Wrangler 也支持在首次部署时自动创建。

Worker 首次收到动态请求时，会通过 D1 `batch()` 幂等执行 `CREATE TABLE/INDEX IF NOT EXISTS`。全新空库会自动建表并写入默认数据，已有数据库不会清空或重建，不需要手工执行 SQL。

本地测试使用独立的 `tests/workers/wrangler.local.jsonc`。其中的数据库名称和全零 UUID 只用于本地模拟 D1，与生产资源无关。

## 本地开发

要求 Node.js 24（其他版本需满足 `package.json` 的 `engines`）。

```bash
npm ci
cp .dev.vars.example .dev.vars
```

在 `.dev.vars` 中设置本地 `ADMIN_PASSWORD`。

构建并启动完整 Workers 预览，首次请求会自动初始化本地空库：

```bash
npm run build
npm run preview
```

本地数据库默认保存在 `.wrangler/state`，不会连接远程数据库。仅开发前端时也可以运行 `npm run dev`。

## 测试

```bash
# 类型检查
npm run typecheck

# 排名、赛季与 Schema 一致性单元测试
npm run test:unit

# 生产构建 + 临时本地 D1 + 真实 Workers 业务回归
npm run test:workers
```

集成测试只使用 `.wrangler/integration` 下的本地模拟 D1，不需要 Cloudflare 登录、数据库 ID 或生产环境变量。测试从**完全无表、未执行任何迁移**的数据库启动，验证自动建表和默认数据，再检查 SSR、鉴权、球员/组别/比赛增删改、排行榜、网站与规则设置、CSV 导出和删除一致性。

## 在 Cloudflare 后台部署

### 1. 准备 D1

可以直接选择现有 `tennis-rank-db`，也可以新建 D1：

- **原数据库**：直接使用，不清空、不重建数据。
- **全新数据库**：绑定后首次访问自动建表并写入默认数据，不需要在 D1 Console 手工执行 SQL。

现有数据结构继续作为兼容契约，本次没有为追求“升级”而重写表结构。

### 2. 创建 Worker 并绑定 D1

在 **Workers & Pages** 创建名为 `cf-match-rank` 的 Worker，然后进入 **Settings → Bindings**：

1. 添加 **D1 database** 绑定。
2. Variable name 填写 `DB`。
3. 在下拉列表选择原数据库或新数据库。

Worker 名称必须与 `wrangler.jsonc` 一致，绑定名称必须是大写 `DB`。

### 3. 配置唯一 Secret

进入 **Settings → Variables and Secrets**，添加：

| 名称 | 类型 | 值 |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Secret | 后台管理员口令 |

不需要配置 `CLOUDFLARE_D1_DATABASE_ID`、`NODE_VERSION` 或其他应用变量。仓库根目录的 `.nvmrc` 已声明 Node 24。

### 4. 连接 GitHub 仓库（Workers Builds）

进入 **Settings → Build → Connect**，选择本仓库，生产分支使用 `main`。在“构建设置”页面按以下值填写：

| 界面字段 | 填写内容 | 说明 |
| --- | --- | --- |
| 项目名称 | `cf-match-rank` | 必须与 `wrangler.jsonc` 的 `name` 一致，否则构建报错 |
| 构建命令 | `npm run build` | 默认命令即可；Nitro 会生成 `.output` 和 Wrangler 重定向配置 |
| 部署命令 | `npx wrangler deploy` | 默认命令即可；在根目录执行，通过重定向配置读取 `.output/server/wrangler.json` |
| 预览命令 | `npx wrangler versions upload` | **建议替换默认的 `npx wrangler preview`**（原因见下方说明） |
| 路径（高级设置 → 路径） | `/` 或留空 | 仓库根目录 |
| API 令牌（高级设置） | 保持自动生成的 `cf-match-rank build token` | 不要手动换成无权限的令牌 |
| 变量名称（高级设置 → 构建变量） | **留空，不添加** | 这里是 CI 构建变量，不是运行时 `ADMIN_PASSWORD` |

**为什么预览命令改为 `npx wrangler versions upload`？**
默认的 `npx wrangler preview` 属于新版 Worker Previews，官方明确其**不继承生产环境的 D1 绑定和 Secret**，且需要 `database_id`。改成 `npx wrangler versions upload` 后会生成版本预览链接（Version URL），并直接继承生产 Worker 已绑定的 `DB` 和 `ADMIN_PASSWORD`。
注意：该命令要求 Worker 已至少成功部署过一次（请先确认 `main` 生产分支首次构建成功）；预览链接直接操作绑定的 `DB` 数据库，不要在预览环境乱改生产数据。

### 5. 验证并绑定域名

先通过 `workers.dev` 检查前台数据、球员详情、后台登录（依赖 `ADMIN_PASSWORD`）和 CSV 导出，再绑定域名。

### 6. 命令行部署（可选）

在 Worker 已通过后台配置 `DB` 和 `ADMIN_PASSWORD` 后，可直接运行：

```bash
npx wrangler login
npm run deploy
```

`npm run deploy` 等价于 `npm run build && wrangler deploy`，部署会继承现有 `DB` 绑定，不需要传入数据库 ID。

## 部署到 Cloudflare Pages（备选方案）

Pages 仍在维护可用，但界面字段与 Workers Builds 完全不同：**Pages 只有“构建命令”和“构建输出目录”，没有“部署命令 / 预览命令”字段**（那两个字段属于 Workers Builds 页面，不要混用）。

### 方式 A：Pages Git 集成（连接 GitHub 仓库自动部署）

在 **Workers & Pages → Create → Pages（导入现有仓库）** 中连接本仓库，构建配置填写：

| 字段 | 填写内容 |
| --- | --- |
| 项目名称 | 自定义（例如 `cf-match-rank-pages`） |
| 生产分支 | `main` |
| 框架预设 | `None`（无） |
| 构建命令 | `npm run build:pages`（即 `nuxt build --preset cloudflare_pages`） |
| 构建输出目录 | `dist`（不能填 `.output`） |
| 根目录 | `/`（留空） |

保存并首次部署后，进入 Pages 项目的 **设置 → 绑定（Bindings）** 添加 D1 绑定（名称 `DB`，选择数据库），进入 **设置 → 变量和机密** 添加 `ADMIN_PASSWORD`（机密类型），然后在 **部署（Deployments）** 里点“重试部署”或再推一次提交使其生效。

### 方式 B：本地构建后用命令行直传 Pages（Direct Upload）

```bash
npm run deploy:pages -- --project-name <你的Pages项目名>
```

首次执行会提示自动创建该 Pages 项目。之后仍需在 Pages 后台按方式 A 配好 `DB` 绑定和 `ADMIN_PASSWORD` Secret。注意：Pages 的 D1 和 Secret 是项目级配置，与 Workers 项目的配置互不相通；同一个域名同一时间只能绑定在 Workers 或 Pages 其中一个上面。

## 常用脚本

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | Nuxt 开发服务 |
| `npm run build` | Workers 生产构建（默认预设 `cloudflare_module`） |
| `npm run build:pages` | Pages 生产构建（预设 `cloudflare_pages`，输出 `dist`） |
| `npm run preview` | 使用独立本地 D1 运行 Workers 构建产物 |
| `npm run deploy` | 构建并使用根目录 `wrangler deploy` 部署 Workers |
| `npm run deploy:pages` | 构建 Pages 产物并通过 `wrangler pages deploy dist` 直传 |
| `npm run typecheck` | Nuxt/Vue/服务端类型检查 |
| `npm run test:unit` | 单元测试 |
| `npm run test:workers` | Workers + 本地 D1 集成测试 |
| `npm run db:generate` | 根据 Drizzle Schema 生成新的 SQL 草案 |
| `npm run db:migrate:local` | 初始化独立本地 D1 |
| `npm run cf-typegen` | 生成 Cloudflare 绑定类型 |

## 目录结构

```text
app/                    # Nuxt 4 应用、页面、组件和样式
server/api/             # 公开与后台 API
server/utils/           # 鉴权、D1、应用状态
shared/                 # Drizzle Schema、排名与赛季共享逻辑
migrations/             # 本地或全新数据库初始化 SQL
tests/unit/             # 纯逻辑单元测试
tests/workers/          # 真实 Workers 集成测试及独立本地配置
wrangler.jsonc          # 生产 Workers 配置，仅声明 DB 绑定名
```
