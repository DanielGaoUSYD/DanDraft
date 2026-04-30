# `components/` — 组件根目录

## `ui/`（设计系统）

由 shadcn/ui 生成与维护。**禁止**在此目录添加业务组件或调用领域 API。

新增基础控件请使用项目既有 CLI/约定（见仓库根目录 `components.json`），并保持 `@/components/ui/*` 导入路径不变。

## 其他

业务与壳层组件已迁移至：

- `@/features/*`
- `@/shell/*`
- `@/shared/*`

此处仅保留 `ui/` 子树。
