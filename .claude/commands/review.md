# /review - 代码审查命令

对当前变更进行全面的代码审查，确保符合 CLAUDE.md 规范和设计要求。

## 执行步骤

1. **读取设计规范**
   - 查找对应的 spec 文件 (`.claude/docs/specs/`)
   - 理解设计意图和验收标准

2. **审查代码实现**
   - **Backend 审查**:
     - 是否遵循 FastAPI 最佳实践
     - 错误处理是否透明（不隐藏错误）
     - 是否有完整的类型注解
     - 异步函数使用是否正确

   - **Frontend 审查**:
     - 是否符合 Dieter Rams 设计原则
     - 颜色使用是否正确（白/灰/橙色 #FF4400）
     - 是否避免了渐变和阴影
     - 组件是否简洁、功能清晰

   - **通用审查**:
     - DRY 原则：是否有重复代码
     - KISS 原则：是否过度工程
     - 文件是否都有用（无孤立文件）

3. **检查测试覆盖率**
   ```bash
   # Backend
   pytest --cov=app --cov-report=term-missing

   # Frontend
   npm test -- --coverage
   ```
   - 确保覆盖率 > 80%
   - 检查关键路径是否有测试

4. **验证文档完整性**
   - API 端点是否有文档
   - 复杂逻辑是否有注释
   - 是否有对应的 Mermaid 图表

5. **生成审查报告**
   - 保存到 `.claude/docs/reviews/{date}-{feature}-review.md`

## 审查标准

### ✅ 必须通过
- 测试覆盖率 ≥ 80%
- 无重复代码
- 错误处理透明
- 符合设计规范

### ⚠️ 警告（建议修复）
- 代码复杂度过高
- 缺少类型注解
- 注释不足

### 🚫 阻断（必须修复）
- 测试未通过
- 违反 Rams 设计原则（前端）
- 隐藏错误或 silent failure
- 硬编码敏感信息

## 输出示例

```markdown
# 代码审查报告 - Citation Network Feature
**日期**: 2025-01-15
**审查者**: reviewer-agent
**状态**: ✅ 通过（有建议）

## Backend 审查

### ✅ 通过项
- 测试覆盖率 85% (target: 80%)
- 使用了完整的类型注解
- 错误处理透明，使用自定义异常
- 异步函数使用正确

### ⚠️ 建议改进
1. `citation_network.py:42` - 复杂度较高，建议拆分函数
   ```python
   # 当前
   def build_network(papers, references):  # 太长
       ...

   # 建议
   def build_network(papers, references):
       nodes = _create_nodes(papers)
       links = _create_links(references)
       return Graph(nodes, links)
   ```

2. `search.py:28` - 缺少日志记录
   ```python
   # 建议添加
   logger.info(f"Fetching papers for query: {query}")
   ```

## Frontend 审查

### ✅ 通过项
- 严格遵守 Rams 设计原则
- 颜色使用正确（白/灰/橙 #FF4400）
- 无渐变和阴影
- 组件简洁清晰

### 🚫 必须修复
1. `ForceGraph.tsx:15` - 违反设计原则
   ```tsx
   // ❌ 当前
   <div style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>

   // ✅ 应该
   <div className={styles.container}>  // 无阴影
   ```

2. 测试覆盖率 78% - 未达到 80% 目标
   - 缺少对 `handleNodeClick` 的测试
   - 缺少对错误状态的测试

## 总体评价
代码质量良好，但有 1 处阻断问题和 2 处建议改进。

## 下一步
1. 🚫 修复 ForceGraph 的 boxShadow 问题
2. 🧪 补充前端测试到 80%
3. ⚠️ 考虑重构 build_network 函数

**预计修复时间**: 30 分钟
```

## 使用场景
- PR 提交前的自我审查
- 功能开发完成后的质量检查
- 定期代码质量审计
