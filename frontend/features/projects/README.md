# `features/projects/` — 课题 / 提案业务组件

## `components/`

- `project-detail.tsx` — 管理员 / 赞助方 / 学生共用的课题详情（权限由 `viewerRole` 驱动）。
- `project-form.tsx` — 创建与编辑课题的表单，字段与后端 DTO 对齐。

## 引用示例

```ts
import { ProjectDetail } from "@/features/projects/components/project-detail"
import { ProjectForm } from "@/features/projects/components/project-form"
```
