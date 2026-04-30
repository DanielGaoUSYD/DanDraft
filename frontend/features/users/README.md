# `features/users/` — 管理员用户管理 UI

## `components/`

- `users-list-view.tsx` — 用户列表（搜索、筛选、分页、新建入口）。
- `new-user-dialog.tsx` — 新建用户对话框。
- `temp-password-dialog.tsx` — 展示一次性临时密码（与提案审批等流程复用）。

路由入口：`app/admin/users/*`。

## 引用示例

```ts
import { UsersListView } from "@/features/users/components/users-list-view"
import { TempPasswordDialog } from "@/features/users/components/temp-password-dialog"
```
