# 代码质量标准

## 核心原则：真实调用，拒绝冗余

### 1. 禁止使用硬编码和模板方法

**❌ 不允许的做法**：
```typescript
// 错误示例：使用硬编码模板作为备份
function generateScript() {
  try {
    return await callAPI();
  } catch (error) {
    // ❌ 不要这样做！
    return "这是一段硬编码的文本...";
  }
}
```

**✅ 正确的做法**：
```typescript
// 正确示例：真实调用API，失败就抛出错误
async function generateScript() {
  const result = await callAPI();
  if (!result) {
    throw new Error("API调用失败，请检查配置");
  }
  return result;
}
```

### 2. 不要写降级/备份代码

- **不要有fallback函数**
- **不要有降级逻辑**
- **不要有模板文本**
- **不要有硬编码内容**

如果API调用失败：
1. 查看官方文档找到正确的调用方法
2. 检查API密钥和配置
3. 修复实际问题
4. **绝不**使用硬编码内容来"掩盖"问题

### 3. 保持代码简洁

- 每个函数只做一件事
- 没有冗余代码
- 没有"just in case"的备份逻辑
- 失败就让它失败，然后去解决根本问题

### 4. 错误处理原则

```typescript
// ✅ 正确的错误处理
async function callModel() {
  const response = await fetch(API_URL, config);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(`API调用失败: ${response.status} - ${error.message}`);
  }
  
  return await response.json();
}

// ❌ 错误的错误处理
async function callModel() {
  try {
    return await fetch(API_URL, config);
  } catch (error) {
    // 不要这样做！
    console.warn("API失败，使用备用方法");
    return generateFallbackContent(); // ❌
  }
}
```

### 5. 开发流程

遇到API调用问题时：
1. ✅ 查看官方API文档
2. ✅ 检查请求参数格式
3. ✅ 验证API密钥
4. ✅ 测试API端点
5. ✅ 修复实际问题
6. ❌ **不要**写备份代码绕过问题

## 总结

**要实实在在地调用模型生成内容，不要有任何硬编码的备份或降级方案。**

代码应该：
- 简洁
- 真实
- 可靠
- 没有冗余

如果功能不工作，就去解决根本问题，而不是写一堆无意义的备份代码。
