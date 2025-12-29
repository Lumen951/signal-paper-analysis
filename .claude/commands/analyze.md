# /analyze - 论文分析命令

分析给定的学术论文或研究主题，生成详细的技术分析报告。

## 执行步骤

1. **理解查询**
   - 确认分析目标（论文、主题、算法等）
   - 识别关键概念和术语

2. **文献调研**（如果需要）
   - 使用 context7 MCP 查询相关技术文档
   - 识别相关的库、框架或算法

3. **核心概念提取**
   - 提取主要算法或方法
   - 识别关键技术点
   - 分析技术依赖关系

4. **生成可视化**
   - 创建 Mermaid 流程图或序列图
   - 保存到 `docs/diagrams/{topic}-flow.mermaid`

5. **输出分析报告**
   - 核心概念摘要
   - 技术实现要点
   - 潜在挑战和解决方案
   - 保存到 `.claude/docs/research/{topic}-analysis.md`

## 使用示例

```bash
/analyze "Signal Protocol的Double Ratchet算法"
```

## 输出示例

```markdown
# Double Ratchet 算法分析

## 核心概念
1. **对称密钥棘轮** (Symmetric-key ratchet)
   - 使用 KDF 从根密钥派生链密钥
   - 每次消息后更新链密钥

2. **DH 棘轮** (Diffie-Hellman ratchet)
   - 每次 DH 交换更新根密钥
   - 提供前向保密性

## 技术实现要点
- 密钥派生：使用 HKDF
- DH 交换：使用 X25519
- 消息加密：使用 AES-256-CBC + HMAC-SHA256

## Mermaid 流程图
已保存到: docs/diagrams/double-ratchet-flow.mermaid
```

## 注意事项
- 分析要准确且有技术深度
- 避免过于抽象，提供具体实现细节
- 生成的 Mermaid 图必须清晰易懂
