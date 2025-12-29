# /catchup - 快速同步命令

快速同步当前分支的所有变更，生成简洁的变更摘要。

## 执行步骤

1. **获取变更文件列表**
   ```bash
   git diff --name-only main...HEAD
   ```

2. **读取变更文件**
   - 读取所有修改的文件
   - 识别文件类型（backend/frontend/config）

3. **分析变更内容**
   - 识别主要变更类型（新功能/bug修复/重构）
   - 提取关键修改点

4. **生成摘要**
   - 按类型分组摘要
   - 突出重要变更

## 输出示例

```markdown
## 变更摘要 (main...feature/citation-network)

### Backend 变更 (3 files)
- ✅ `backend/app/services/citation_network.py` - 新增引用网络构建服务
- 🔧 `backend/app/api/search.py` - 添加 /search 端点
- 🧪 `backend/tests/test_citation_network.py` - 添加单元测试

### Frontend 变更 (2 files)
- ✅ `frontend/src/components/ForceGraph.tsx` - 新增力导向图组件
- 🎨 `frontend/src/styles/Graph.module.css` - Rams 风格样式

### 核心功能
- 实现了从 OpenAlex 获取论文的完整流程
- 使用 NetworkX 构建引用网络
- 前端可视化展示力导向图

### 测试覆盖率
- Backend: 85% (target: 80%)
- Frontend: 78% (需要补充测试)

### 下一步
- [ ] 补充前端测试到 80%
- [ ] 添加错误处理边界情况
- [ ] Code review by reviewer agent
```

## 使用场景
- 中断工作后快速回到上下文
- 向团队成员说明当前进度
- 准备 PR 前整理变更
