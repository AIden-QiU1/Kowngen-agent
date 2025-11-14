# 代码修改偏好设置

## 文件操作工具使用规则

**重要：不要使用 serena 的文件编辑工具**

在修改代码文件时，必须使用以下工具：
- ✅ **Edit** - 用于编辑现有文件的内容
- ✅ **Write** - 用于创建新文件或完全重写文件
- ❌ **禁止使用** `mcp__serena__replace_regex` 等 serena 工具
- ❌ **禁止使用** `mcp__serena__replace_symbol_body` 等 serena 符号编辑工具
- ❌ **禁止使用** `mcp__serena__insert_after_symbol` 等 serena 插入工具
- ❌ **禁止使用** 所有 `mcp__serena__*` 开头的代码编辑相关工具

## 原因
用户明确要求使用标准的 Edit 和 Write 工具，而不是 serena 提供的编辑工具。

## 示例
```typescript
// ✅ 正确做法
使用 Edit 工具修改文件内容
使用 Write 工具创建新文件

// ❌ 错误做法
使用 mcp__serena__replace_regex
使用 mcp__serena__replace_symbol_body
使用 mcp__serena__insert_after_symbol
使用 mcp__serena__insert_before_symbol
```

## 适用范围
所有代码文件的创建和修改操作。

## 注意事项
- 只在读取代码、查找符号、搜索文件时可以使用 serena 工具
- 任何涉及写入、修改、替换代码的操作都必须使用 Edit 或 Write 工具
- 这是用户的强制性要求，必须严格遵守
