# cf-match-rank 全量技术栈重构方案

## 1. 目标与结论

本次直接将项目从 **Nuxt 3 + Tailwind 3 + Cloudflare Pages** 重构为 **Nuxt 4 + Tailwind 4 + Cloudflare Workers Static Assets**，通过 Workers Builds 连接 GitHub 仓库部署。

本次不保留 Pages 兼容构建，不引入新的应用框架，不改变现有产品功能、路由、API、管理员登录方式及网站视觉设计。线上通过名称为 `DB` 的运行时绑定连接 Cloudflare 后台选择的原 D1 或全新 D1，仓库不固定数据库名称或 ID。

## 2. 已完成的现状校验

- 当前 `main` 基线为合并提交 `67abc42`，已完整克隆并在独立分支 `refactor/nuxt4-workers` 工作。
- 当前基线执行 `npm ci` 与 `npm run build` 成功；实际基线为 Nuxt 3.21.1、Nitro 2.13.1、Vite 7.3.1、Vue 3.5.28、Tailwind 3。
- 当前声明依赖中的 Pinia、`@pinia/nuxt`、VueUse、date-fns、clsx、tailwind-merge 没有业务引用，可以安全移除。
- 日期选择器目前运行时从 jsDelivr/unpkg 加载 flatpickr；本次改为 npm 本地依赖并保留原交互和主题。
- 当前仓库没有迁移目录。本次补齐本地/新库初始化 SQL，但不会连接或修改生产 D1。
- Nuxt 4.7.1 要求 Node `^22.22.3 || ^24.15.0 || >=26.0.0`；实施与 CI 统一使用 Node 24。
- 截至实施时核实的目标版本：Nuxt 4.7.1、Vue 3.5.48、Vue Router 5.7.7、Tailwind 4.3.5、Wrangler 4.177.0、Drizzle ORM 0.45.4、Drizzle Kit 0.31.11、flatpickr 4.6.13、`@lucide/vue` 1.96.0。

## 3. 不可变化的兼容契约

### 3.1 页面与功能

- 保留 `/`、`/player/[id]`、`/admin` 及其全部后台页面。
- 前台全部数据公开、免登录；不增加个人登录、个人中心或权限分级。
- 仅保留现有后台管理员口令与 `auth` Cookie 行为，不在本次改变鉴权设计。
- 保留球员、组别、比赛、导入导出、排行榜规则、赛季过滤和网站设置功能。
- 保留标题、公告、背景图 URL、favicon；适配长标题、自定义背景图和移动端。
- 保留现有多巴胺运动风的色板、奖牌、阴影、圆角、动画及 flatpickr 主题。

### 3.2 API 与数据

- 保留 `/api/data`、`/api/ranking`、`/api/login` 以及 `group`、`match`、`player`、`rules`、`settings` 下所有现有端点。
- 保留 FormData 字段、响应文本/JSON 结构、状态码、登录跳转和 Cookie 名称。
- 保留 D1 表名、列名、索引和 `settings`、`players`、`matches` 数据格式。
- 运行时只约定 D1 绑定名 `DB`；可在 Cloudflare 后台选择原 `tennis-rank-db` 或新数据库，数据库名称和 ID 不写入仓库。
- 本次测试只使用本地 D1；不执行任何远程迁移，不访问生产数据。

## 4. 目标目录与代码改造

### 4.1 Nuxt 4 目录

将应用代码迁移到 Nuxt 4 默认 `app/`：

```text
app/
├── app.vue
├── assets/css/main.css
├── components/
├── composables/
├── features/ranking/components/
├── layouts/
└── pages/
server/
shared/
tests/
docs/
```

- 根目录 `shared/` 作为 Nuxt 4 的应用/服务端共享代码目录。
- 共享代码显式通过 `#shared/*` 导入，避免 `~` 在 Nuxt 4 中指向 `app/` 后产生路径错误。
- 服务端跨文件导入使用根目录别名 `~~/server/*`。
- 保留现有组件和垂直切片结构，不重写业务逻辑。

### 4.2 框架与类型

- 升级 Nuxt、Vue、Vue Router，移除 Pages 专用配置。
- 使用 Nuxt 4 生成的多 tsconfig 引用，移除旧的 React JSX、Node-only types 等遗留配置。
- 为 D1 事件上下文补充明确类型，减少服务端 `any`。
- 运行时配置在事件处理函数内读取，保持 `ADMIN_PASSWORD` Secret 兼容。
- 启用 Nuxt 4 当前稳定构建链，不单独手工固定 Nitro/Vite 内部版本。

### 4.3 Tailwind 4

- 用 `tailwindcss` 与 `@tailwindcss/vite` 替换 `@nuxtjs/tailwindcss`。
- 删除 `tailwind.config.js`，将颜色、字体、圆角、阴影、动画令牌迁移到 `main.css` 的 `@theme`。
- 将 `@tailwind` 指令替换为 `@import "tailwindcss"`。
- 将 `theme()` 改为 CSS 变量，并处理 `outline-none` 等 v4 行为差异。
- 保留组件模板和设计 token 值，避免视觉重设计。

### 4.4 flatpickr 本地化

- 使用 flatpickr npm 包、官方类型和中文语言包。
- 删除动态 CDN 脚本、样式加载及超时重试代码。
- 保留范围选择、单日双击、清空按钮、选择提示、手动输入回退相关数据处理和页面高度锁定逻辑。
- 保留原 CSS 主题，日期面板外观不因技术升级改变。

### 4.5 Workers 与 D1 配置

新增 `wrangler.jsonc`：

- Nitro 使用 `cloudflare_module`，开启 Workers 部署配置生成。
- Workers 开启 observability、Preview URL。
- 生产配置只声明 `DB` 绑定名，不包含数据库名称、数据库 ID 或对应环境变量。
- Cloudflare 后台可将 `DB` 绑定到原数据库或新数据库；后续部署继承同名绑定。
- 全新 Worker 未配置绑定时，可使用 Wrangler 4 的 D1 自动创建能力。
- `ADMIN_PASSWORD` 是唯一需要配置的应用 Secret，通过 Cloudflare Secret 管理，不提交真实值。

新增 `migrations/0001_initial_schema.sql` 作为可选手工初始化参考；运行时同源 DDL 位于 `shared/database/bootstrap.ts`，由 `server/middleware/00.database.ts` 在首次动态请求时通过 D1 `batch()` 幂等执行。全新空库自动建表和写入默认数据，已有数据库不会清空或重建。单元测试校验运行时 DDL 与迁移文件一致；独立本地配置 `tests/workers/wrangler.local.jsonc` 使用全零占位 UUID，与生产绑定完全分离。

## 5. 依赖与脚本

### 保留/新增核心依赖

- `nuxt`、`vue`、`vue-router`
- `drizzle-orm`
- `@lucide/vue`
- `flatpickr`

### 开发依赖

- `tailwindcss`、`@tailwindcss/vite`
- `typescript` 5.9 系、`vue-tsc`
- `wrangler`、`@cloudflare/workers-types`
- `drizzle-kit`
- `vitest`

### 删除

- `lucide-vue-next`（已由官方维护的 `@lucide/vue` 替代）
- `@nuxtjs/tailwindcss`
- `@pinia/nuxt`、`pinia`
- `@vueuse/core`
- `date-fns`
- `clsx`、`tailwind-merge`

### 主要脚本

- `dev`、`build`、`preview`、`deploy`
- `typecheck`、`test`、`test:unit`、`test:workers`
- `db:generate`、`db:migrate:local`
- `cf-typegen`

## 6. 测试与验收方案

### 6.1 静态验证

- Node 24 下全新 `npm ci`。
- `npm run typecheck` 无错误。
- `npm run build` 生成 Workers 服务端与静态资源产物。
- Wrangler 配置可解析，产物包含 Worker 入口和资源目录。

### 6.2 单元测试

覆盖：

- 排名规则顺序、启停、去重和缺省回退。
- 积分、胜平负、净胜分、并列名次。
- 相互战绩比较与最终稳定排序。
- 多组别球员、无比赛球员和未知组别比赛。
- 赛季关闭、日期范围、起始/截止单日、最近 N 天。
- 非法日期、天数边界和时区一致的日期计算。

### 6.3 Workers + 本地 D1 集成测试

在临时本地 D1 和真实 Workers 构建产物上验证：

- 首页、球员详情、后台 SSR 页面可访问。
- 从完全无表、未执行任何迁移的 D1 启动，自动建表并初始化默认数据。
- 未授权管理接口返回 401，错误密码返回 403。
- 正确口令登录、Cookie 写入和后台跳转。
- 新增组别、球员、比赛，读取排行榜并核对结果。
- 网站设置、规则设置和 CSV 导出。
- 删除比赛、球员和组别后的数据一致性。
- 全程使用本地模拟 D1，不使用远程凭据。

### 6.4 回归检查

- 对比重构前后页面/API 路径清单。
- 搜索并清除 Pages、旧 Tailwind、CDN flatpickr 和已删除依赖引用。
- 检查生成 CSS 中品牌色、奖牌色、阴影和动画确实存在。
- 检查 Git Diff 不包含真实 Secret、生产 D1 ID、构建产物或本地状态。

## 7. CI 与交付

- 新增 GitHub Actions：Node 24、npm ci、类型检查、单元测试、Workers 本地集成测试。
- 所有本地验证通过后提交到 `refactor/nuxt4-workers`。
- 推送分支并创建面向 `main` 的 PR。
- PR 描述包含技术栈变化、兼容保证、测试结果、部署前需要配置的变量和上线步骤。
- 不执行合并、不创建/修改 Cloudflare 项目、不绑定域名、不运行远程 D1 迁移。

## 8. 合并后的部署要点

1. 在 Cloudflare 后台创建名为 `cf-match-rank` 的 Worker，添加名称为 `DB` 的 D1 绑定并选择原数据库或新数据库。
2. 在 **Variables and Secrets** 中只配置 `ADMIN_PASSWORD` Secret。
3. Workers Builds 连接仓库，生产分支使用 `main`；Node 24 由根目录 `.nvmrc` 声明，不需要构建变量。
4. 构建命令使用默认 `npm run build`，部署命令使用默认 `npx wrangler deploy`（在根目录 `/` 执行，自动使用 `.wrangler/deploy/config.json` 重定向到 `.output/server/wrangler.json`），预览命令改为 `npx wrangler versions upload`（继承生产 Worker 的 `DB` 与 Secret；默认 `npx wrangler preview` 不继承生产绑定）。首次需先让生产分支成功 `deploy` 一次，`versions upload` 才能创建版本预览。
5. 后续部署继承后台 `DB` 绑定，不需要重新填写数据库名称或 ID。Workers Builds 高级设置里的“变量名称”是 CI 构建变量，保持为空。
6. 原 D1 直接复用；全新 D1 首次访问自动建表并写入默认数据，两者都不需要手工执行 SQL。
7. 先在 `workers.dev` 验证，再绑定域名。
8. 若改用 Cloudflare Pages：构建命令填 `npm run build:pages`（`nuxt build --preset cloudflare_pages`），输出目录填 `dist`；Pages 界面没有“部署命令/预览命令”。`nuxt.config.ts` 已仅在非 `cloudflare_pages` 预设时开启 `deployConfig`，防止 Pages 产物内嵌缺少 `database_id` 的 `wrangler.json` 覆盖后台 D1 绑定。Pages 的 `DB` 绑定和 `ADMIN_PASSWORD` Secret 需在 Pages 项目后台单独配置。

## 9. 实施验证记录

- 验证运行时：Node.js 24.24.0。
- Nuxt/Vue/服务端 TypeScript 检查通过。
- 排名、赛季与 Schema 一致性共 19 个单元测试通过。
- 真实 Workers + 临时本地 D1 共 28 项业务检查通过；测试从完全无表数据库启动，全程不预执行迁移。
- Nuxt 4.7.1（Nitro 2.14.0、Vite 8.4.6、Vue 3.5.48）生产构建通过。
- Wrangler 4.177.0 部署 dry-run 通过；在没有数据库 ID 和构建变量的情况下，正确识别 Worker、静态资源、`DB` 和 `ASSETS` 绑定。
- 未连接生产 D1，未执行远程迁移，未修改 Cloudflare 项目或域名。
