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

## D1 绑定方式（纯手动绑定，代码仓库不声明数据库）

根目录 `wrangler.jsonc` **不包含 `d1_databases`**，因此部署脚本不会触发任何数据库自动创建、自动绑定或继承校验。配置里只通过上传元数据声明保留已有 D1 绑定：

```jsonc
{
  "unsafe": {
    "metadata": {
      "keep_bindings": ["d1"]
    }
  }
}
```

这意味着：
- D1 数据库的创建、建表和绑定 **100% 由你在 Cloudflare 后台手动完成**。
- 每次 `wrangler deploy` 只上传代码和静态资源，并通过 `keep_bindings: ["d1"]` 原样保留你在后台手动绑定的 `DB`，不会改动或删除它。
- 数据库结构可用 `migrations/0001_initial_schema.sql` 在 D1 控制台手动执行创建（全部是 `CREATE ... IF NOT EXISTS`）。代码里默认配置和示例球员使用幂等写入（`onConflictDoNothing`），不会覆盖或重复插入已有数据。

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

### 1. 手动创建 D1 并执行建表 SQL

1. 在 Cloudflare 后台进入 **D1 → SQL 数据库（D1 Database）**，点 **创建（Create）**，自己起个名字（也可以用已有数据库）。
2. 创建后进入该数据库的 **控制台（Console）**，把仓库里 [`migrations/0001_initial_schema.sql`](migrations/0001_initial_schema.sql) 的内容完整粘贴进去并点 **执行（Run）**，即可手动创建好全部表和索引。
   - 该脚本全部是 `CREATE TABLE/INDEX IF NOT EXISTS`，对已有库重复执行也不会破坏数据。

### 2. 在 Worker 后台手动绑定 D1 和密码

点进 **Workers & Pages → Worker `cf-match-rank`**（名称必须与 `wrangler.jsonc` 的 `name` 一致），进入 **设置（Settings）→ 绑定（Bindings）**：

1. 确认作用域为 **Production（生产）**。
2. 添加 **D1 database** 绑定：变量名称填大写 **`DB`**，选择第 1 步刚创建好的数据库。
3. 点击 **保存并部署（Save and deploy）**，确保绑定出现在当前生效版本中。

然后进入 **设置 → 变量和机密（Variables and Secrets）**，在 **Production** 作用域添加唯一 Secret：

| 名称 | 类型 | 值 |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Secret | 后台管理员口令 |

不需要配置任何其他应用变量或构建变量。

### 3. 连接 GitHub 仓库（Workers Builds）

进入 **Settings → Build → Connect**，选择本仓库，生产分支使用 `main`。在“构建设置”页面按以下值填写：

| 界面字段 | 填写内容 |
| --- | --- |
| 项目名称 | `cf-match-rank` |
| 构建命令 | `npm run build` |
| 部署命令 | `npx wrangler deploy` |
| 预览命令 | `npx wrangler versions upload`（若不需要非 main 分支预览，也可在构建设置里直接关闭预览构建） |
| 路径（高级设置） | `/` 或留空 |
| API 令牌（高级设置） | 保持自动生成的 `cf-match-rank build token` |
| 变量名称（高级设置 → 构建变量） | 留空，不添加 |

保存后触发部署即可。部署命令就是标准的 `npx wrangler deploy`，没有任何特殊参数；日志里不会再出现 `Provisioning DB` 或 `Creating new D1 Database`，只会保留你手动绑好的 `DB`。

### 4. 验证并绑定域名

先通过 `workers.dev` 检查前台数据、球员详情、后台登录（依赖 `ADMIN_PASSWORD`）和 CSV 导出，再绑定域名。

### 5. 命令行部署（可选）

在 Worker 已通过后台手动绑定 `DB` 并配置好 `ADMIN_PASSWORD` 后：

```bash
npx wrangler login
npm run deploy
```

`npm run deploy` 等价于 `npm run build && wrangler deploy`。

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
| `npm run deploy` | 构建并用 `wrangler deploy` 部署 Workers |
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
wrangler.jsonc          # 生产 Workers 配置（不声明 D1，仅保留后台手动绑定的 D1）
```
