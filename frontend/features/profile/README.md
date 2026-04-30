# `features/profile/` — 个人资料与账号

## `components/`

- `profile-view.tsx` — 各角色「我的资料」主视图（可编辑字段 + 只读系统字段）。
- `change-password-form.tsx` — 修改密码表单。

页面路由仍在 `app/<role>/profile`，此处仅承载可复用 UI。

## 引用示例

```ts
import { ProfileView } from "@/features/profile/components/profile-view"
import { ChangePasswordForm } from "@/features/profile/components/change-password-form"
```
