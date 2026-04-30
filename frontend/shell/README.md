# `shell/` — 应用壳层（布局相关）

与具体业务页面解耦，供多个角色布局复用。

## 内容说明

| 路径 | 说明 |
|------|------|
| `role-switcher.tsx` | 多角色账号切换当前「视图角色」并跳转落地页。 |
| `sidebars/*.tsx` | 各角色侧边导航（admin / student / sponsor / instructor）。 |
| `navigation/back-button.tsx`、`forward-button.tsx` | 浏览器历史前进/后退（赞助方与讲师布局顶栏使用）。 |

## 引用示例

```ts
import { AdminSidebar } from "@/shell/sidebars/admin-sidebar"
import { RoleSwitcher } from "@/shell/role-switcher"
import { BackButton } from "@/shell/navigation/back-button"
```
