# `shared/` — 跨域共享资源

不包含单一业务域专属的页面逻辑。

## `components/`

- `pagination.tsx` — 列表分页条（与应用内 `components/ui/pagination` 不同：后者为 shadcn 分页 primitives）。
- `coming-soon.tsx` — 侧边栏占位页的通用「即将推出」布局。

## `providers/`

- `theme-provider.tsx` — `next-themes` 封装；若根布局启用深色模式，从此处导入。

## 引用示例

```ts
import { Pagination, DEFAULT_PAGE_SIZE } from "@/shared/components/pagination"
import { ComingSoon } from "@/shared/components/coming-soon"
import { ThemeProvider } from "@/shared/providers/theme-provider"
```
