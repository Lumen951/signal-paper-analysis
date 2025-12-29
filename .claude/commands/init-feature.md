# /init-feature - 初始化新功能

启动一个新功能的完整开发流程，从规划到实现。

## 执行步骤

1. **进入 Planning Mode**
   - 自动调用 `EnterPlanMode()`
   - 使用 planner agent 生成详细设计

2. **生成设计文档**
   - 创建 `.claude/docs/specs/{feature}-spec.md`
   - 包含：
     - 功能描述
     - 技术方案
     - API 设计（如果是 backend）
     - 组件设计（如果是 frontend）
     - 验收标准
     - 检查点

3. **创建任务分解**
   - 拆分为多个子任务
   - 定义任务依赖关系
   - 更新 `.claude/progress/PROGRESS.md`

4. **设置开发环境**
   - 创建功能分支 `feature/{feature-name}`
   - 创建必要的文件结构
   - 初始化测试文件

5. **生成 Mermaid 架构图**
   - 创建系统架构图或流程图
   - 保存到 `docs/diagrams/{feature}-architecture.mermaid`

## 输入参数

需要提供以下信息：
- **功能名称**: 简短描述（如 "citation-network"）
- **功能类型**: backend / frontend / fullstack
- **优先级**: high / medium / low
- **预期影响**: 用户故事或业务价值

## 输出示例

```markdown
# 功能初始化完成 - Citation Network Visualization

## 已创建文件
- ✅ `.claude/docs/specs/citation-network-spec.md` - 设计规范
- ✅ `docs/diagrams/citation-network-architecture.mermaid` - 架构图
- ✅ `.claude/progress/PROGRESS.md` - 任务跟踪
- ✅ `feature/citation-network` 分支

## 设计摘要
**目标**: 实现基于 OpenAlex 的引用网络可视化

**技术方案**:
- Backend: FastAPI + NetworkX + httpx
- Frontend: Next.js + react-force-graph-2d
- 数据流: OpenAlex API → NetworkX → JSON → React

**API 设计**:
```
GET /api/search?query={topic}&limit=50
Response: { nodes: [...], links: [...] }
```

**验收标准**:
1. ✅ 能从 OpenAlex 获取 top 50 论文
2. ✅ 构建完整引用网络（论文 + references）
3. ✅ 计算节点位置和社区聚类
4. ✅ 前端正确渲染力导向图
5. ✅ 测试覆盖率 > 80%

## 任务分解（按顺序）

### Phase 1: Backend 核心服务
- [ ] Task 1.1: OpenAlex API 客户端 (backend-dev)
- [ ] Task 1.2: 引用网络构建服务 (backend-dev)
- [ ] Task 1.3: NetworkX 图分析 (backend-dev)
- [ ] Task 1.4: FastAPI 端点 (backend-dev)
- [ ] 检查点 1: Backend 测试通过

### Phase 2: Frontend 可视化
- [ ] Task 2.1: ForceGraph 组件 (frontend-dev)
- [ ] Task 2.2: SearchBar 组件（Rams 风格）(frontend-dev)
- [ ] Task 2.3: 数据获取和状态管理 (frontend-dev)
- [ ] 检查点 2: Frontend 渲染正确

### Phase 3: 集成和优化
- [ ] Task 3.1: Docker Compose 配置
- [ ] Task 3.2: E2E 测试
- [ ] Task 3.3: 性能优化
- [ ] Task 3.4: 代码审查 (reviewer)
- [ ] 检查点 3: 功能完整交付

## 下一步
使用 TDD 开始实现 Task 1.1（OpenAlex API 客户端）:
1. 先编写失败测试 `tests/test_openalex_client.py`
2. 实现最小可行代码
3. 确保测试通过

**准备开始了吗？** 输入确认后我将调用 backend-dev agent 开始 TDD 开发。
```

## 使用场景
- 启动任何新功能开发
- 确保遵循标准化流程
- 自动生成必要文档和结构
