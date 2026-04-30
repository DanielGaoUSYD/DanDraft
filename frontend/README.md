# Frontend（Capstone 管理端）

Next.js App Router 前端；路径别名 `@/*` 映射仓库根目录（见 `tsconfig.json`）。

## 顶层目录职责

| 目录 | 说明 |
|------|------|
| `app/` | 路由与页面组合（应尽量轻薄：数据抓取、`Suspense`、拼装组件）。 |
| `features/` | 按业务域划分的 UI 与交互模块（项目、资料页、用户管理等）。 |
| `shell/` | 跨角色的壳层：侧栏、顶栏导航控件、角色切换等，不包含页面专属业务逻辑。 |
| `shared/` | 多域复用的展示组件与客户端提供者（不含具体业务流程）。 |
| `components/ui/` | **仅** shadcn / 设计系统组件；勿写入领域业务逻辑。 |
| `lib/` | API 客户端、工具函数、与框架无关的逻辑。 |
| `hooks/` | 可复用 React hooks。 |

协作时请先看对应目录下的 `README.md`，再通过 `@/…` 绝对路径引用，避免深层相对路径。

## 脚本

- `npm run dev` — 本地开发
- `npm run build` — 生产构建（含 TypeScript 检查）
