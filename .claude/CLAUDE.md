# Academic Paper Analysis Tool - Claude Code Configuration

> 项目宪法 - 所有 Agents 必须遵守的核心规范

---

## 🎯 项目概述

**目标**: 构建一个学术论文分析工具，使用力导向图可视化特定领域论文的演化关系

**核心功能**:
- 从 OpenAlex API 获取论文数据
- 构建引用网络（Citation Network）
- 使用 NetworkX 进行图分析（中心性、聚类）
- 力导向图可视化展示

---

## 🚨 核心规则：强制执行

### 软件工程原则

#### 1. DRY (Don't Repeat Yourself)
- ✅ 零代码重复容忍度
- ✅ 每个功能必须只存在于一个地方
- ❌ 禁止重复文件或备选实现

#### 2. KISS (Keep It Simple, Stupid)
- ✅ 实现能工作的最简单方案
- ❌ 禁止过度工程或不必要的复杂性
- ✅ 代码模式要直观、可维护

#### 3. Clean File System
- ✅ 所有现有文件必须被使用或删除
- ❌ 禁止孤立、冗余或未使用的文件
- ✅ 清晰、逻辑化的文件结构组织

#### 4. 透明错误处理（极其重要！）

**❌ 禁止做的事**:
- 隐藏错误或使用掩盖问题的 fallback 机制
- Silent failures
- 通用的 "something went wrong" 消息

**✅ 必须做的事**:
- 所有错误必须正确显示给用户
- 错误信息必须清晰、可操作、诚实
- 包含上下文：什么失败了、为什么、如何修复

**示例**:
```python
# ❌ 错误做法
try:
    result = fetch_papers(query)
except:
    result = []  # 隐藏错误！

# ✅ 正确做法
try:
    result = fetch_papers(query)
except HTTPError as e:
    raise PaperFetchError(
        f"Failed to fetch papers for query '{query}': {e}. "
        f"Check your internet connection or OpenAlex API status."
    )
```

---

## 🛠️ 技术栈

### Backend
- **框架**: FastAPI 0.100+
- **Python**: 3.10+
- **图分析**: NetworkX 3.0+
- **HTTP 客户端**: httpx
- **API**: OpenAlex API
- **测试**: pytest, pytest-asyncio
- **代码格式化**: black, isort
- **类型检查**: mypy

### Frontend
- **框架**: Next.js 14+ (App Router)
- **React**: 18+
- **可视化**: react-force-graph-2d
- **TypeScript**: 5.0+
- **样式**: CSS Modules（符合 Rams 设计原则）
- **测试**: Jest, React Testing Library

### DevOps
- **容器化**: Docker, Docker Compose
- **CI/CD**: GitHub Actions

---

## 🎨 设计哲学（CRITICAL）

### Dieter Rams' 10 Principles of Good Design

**必须严格遵守**:

1. **Good design is innovative** - 功能创新，但不为创新而创新
2. **Good design makes a product useful** - 强调功能性
3. **Good design is aesthetic** - 简约、工业风格
4. **Good design makes a product understandable** - 高功能可理解性
5. **Good design is unobtrusive** - 工具性，不抢戏
6. **Good design is honest** - 不夸大功能
7. **Good design is long-lasting** - 避免时髦设计
8. **Good design is thorough down to the last detail** - 细节完美
9. **Good design is environmentally-friendly** - 资源高效
10. **Good design is as little design as possible** - Less but better

### 视觉规范

**颜色**:
- 主色：白色/米白色 (#FFFFFF, #F5F5F5)
- 文本：严格深灰 (#333333)
- 强调色：橙色 (#FF4400) - **仅用于活动状态**
- ❌ 禁止：渐变、阴影

**布局**:
- 清晰的网格系统
- 高功能可理解性
- 大量留白

**组件**:
- 节点：简单几何圆形
  - 颜色：按社区聚类编码
  - 大小：按引用数量缩放
- 搜索框：居中、清晰
- 画布：干净、无干扰

---

## 🔄 开发流程（强制）

### 1. Planning Mode（必须）
- 所有新功能必须先进入 Planning Mode
- 生成详细设计方案到 `.claude/docs/specs/`
- 定义检查点和验收标准

### 2. TDD 开发（强制）
```
🔴 Red → 🟢 Green → 🔵 Refactor
```

**工作流**:
1. 先编写失败的测试
2. 运行测试确认失败
3. 实现最小可行代码
4. 运行测试确认通过
5. 重构优化

**测试要求**:
- 单元测试覆盖率 > 80%
- 集成测试覆盖核心流程
- E2E 测试覆盖关键用户路径

### 3. 代码审查（强制）
- 所有代码必须通过 reviewer agent 审查
- 确保符合设计规范和 CLAUDE.md

### 4. 文档化（强制）
- API 端点必须有完整文档
- 复杂算法必须有 Mermaid 流程图
- 设计决策记录到 `.claude/docs/architecture/`

---

## 🤖 Subagent 强制规则

**防止主 Agent 偷懒 - 必须使用专业 Subagent**:

| 任务类型 | 必须使用 | 输出位置 |
|---------|---------|---------|
| 架构设计 | planner | `.claude/docs/specs/` |
| 论文分析 | researcher | `.claude/docs/research/` |
| Backend Python 代码 | backend-dev | `backend/` |
| Frontend React/Next.js 代码 | frontend-dev | `frontend/` |
| 代码审查 | reviewer | `.claude/docs/reviews/` |

**工作流示例**:
```
用户需求
  ↓
主 Agent 读取 CLAUDE.md
  ↓
Task(subagent_type="planner", ...) → 生成 spec
  ↓
Task(subagent_type="backend-dev", ...) → 实现后端
  ↓
Task(subagent_type="frontend-dev", ...) → 实现前端
  ↓
Task(subagent_type="reviewer", ...) → 代码审查
```

---

## 📁 文件系统通信

**Agent 之间通过文件交流**:

### 规范路径
- 设计规范: `.claude/docs/specs/{feature}-spec.md`
- 研究文档: `.claude/docs/research/{topic}-analysis.md`
- 架构文档: `.claude/docs/architecture/{component}-design.md`
- 审查报告: `.claude/docs/reviews/{date}-review.md`

### 示例
```bash
# Planner 写入
.claude/docs/specs/citation-network-spec.md

# Backend-dev 读取并实现
读取 citation-network-spec.md → 实现 backend/app/services/citation_network.py

# Reviewer 审查
读取 spec + 代码 → 写入 .claude/docs/reviews/2025-01-15-citation-review.md
```

---

## 📊 上下文管理

### 进度跟踪
- 当上下文超过 100k tokens 时，将进度写入 `.claude/progress/PROGRESS.md`
- 重大变更前记录状态
- 使用 `/context` 监控使用情况

### Document & Clear 策略
```bash
# 记录进度
claude -p "将当前开发进度写入 .claude/progress/PROGRESS.md"

# 清空上下文
/clear

# 继续工作
claude -p "读取 .claude/progress/PROGRESS.md 并继续实现"
```

---

## 🧪 测试规范

### Backend 测试
```python
# tests/test_citation_network.py
import pytest
from app.services.citation_network import build_network

def test_build_network_returns_valid_graph():
    """测试构建引用网络返回有效图结构"""
    papers = [...]
    graph = build_network(papers)

    assert graph.nodes is not None
    assert graph.links is not None
    assert len(graph.nodes) > 0
```

### Frontend 测试
```typescript
// __tests__/SearchBar.test.tsx
import { render, screen } from '@testing-library/react';
import SearchBar from '@/components/SearchBar';

test('renders search input', () => {
  render(<SearchBar />);
  const input = screen.getByPlaceholderText('Search papers...');
  expect(input).toBeInTheDocument();
});
```

---

## 🔒 安全实践

### API Keys 管理
```bash
# ✅ 使用环境变量
OPENALEX_API_KEY=your_key_here

# ❌ 永远不要硬编码
api_key = "sk-..."  # 危险！
```

### .claude/ 目录保护
- ✅ 可以随时读取 `.claude/` 下的任何文件
- 🚫 **禁止修改** `.claude/` 下的任何文件
- 🚫 **禁止删除** `.claude/` 目录或其中的文件

如需修改配置：
1. 明确告知用户当前配置禁止修改
2. 建议用户自行手动编辑文件
3. 或临时调整权限后再操作

---

## 📦 项目结构

```
signal-paper-analysis/
├── .claude/                      # Claude Code 配置
│   ├── CLAUDE.md                # 本文件
│   ├── commands/                # 自定义命令
│   ├── agents/                  # Subagent 配置
│   ├── docs/                    # Agent 通信文档
│   │   ├── specs/              # 设计规范
│   │   ├── architecture/       # 架构文档
│   │   └── research/           # 研究文档
│   └── progress/               # 进度跟踪
├── backend/
│   ├── app/
│   │   ├── api/                # FastAPI 路由
│   │   ├── services/           # 业务逻辑
│   │   ├── models/             # 数据模型
│   │   └── utils/              # 工具函数
│   ├── tests/                  # 测试
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js App Router
│   │   ├── components/         # React 组件
│   │   ├── styles/             # CSS Modules
│   │   └── types/              # TypeScript 类型
│   ├── __tests__/              # 测试
│   ├── Dockerfile
│   └── package.json
├── docs/
│   ├── diagrams/               # Mermaid 图表
│   └── api/                    # API 文档
├── docker-compose.yml
├── ROADMAP.md
└── README.md
```

---

## 🎯 验收标准

### 每个功能必须满足
- ✅ 有完整的 TDD 测试（覆盖率 > 80%）
- ✅ 通过 reviewer agent 审查
- ✅ 符合 Rams 设计原则（前端）
- ✅ 有完整文档（API/组件）
- ✅ 通过 pre-commit hooks（pytest/lint）

---

## 🚀 快速参考

### Backend 命令
```bash
# 运行测试
pytest tests/ -v --cov=app --cov-report=term-missing

# 代码格式化
black app/ tests/
isort app/ tests/

# 类型检查
mypy app/

# 启动服务
uvicorn app.main:app --reload
```

### Frontend 命令
```bash
# 运行测试
npm test

# 开发服务器
npm run dev

# 构建
npm run build

# Lint
npm run lint
```

### Docker
```bash
# 启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

---

## 📚 参考资料

### 设计哲学
- [Dieter Rams: 10 Principles](https://www.vitsoe.com/us/about/good-design)
- [Braun Design Archive](https://www.braun.com/en-us/design)

### 技术文档
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [NetworkX Documentation](https://networkx.org/documentation/stable/)
- [OpenAlex API](https://docs.openalex.org/)
- [react-force-graph](https://github.com/vasturiano/react-force-graph)

---

## 🔄 Meta-Learning

### 持续改进
- 每个里程碑完成后，进行 Meta 回顾
- 分析哪些地方出现问题或反复修改
- 生成改进的 prompt 模板
- 更新 CLAUDE.md 和自定义命令

### 历史学习
```bash
# 查看历史会话
claude --history

# 恢复某个会话学习经验
claude --resume <session-id>

# 分析常见错误模式
grep -r "Error" ~/.claude/projects/ | \
  claude -p "分析这些错误，建议如何改进 CLAUDE.md"
```

---

## ⚠️ 重要提醒

1. **所有新功能必须先进入 Planning Mode**
2. **严格遵守 TDD 流程**
3. **前端必须符合 Rams 设计原则**
4. **不要隐藏错误 - 透明化所有问题**
5. **使用 Subagent 完成专业任务 - 不要偷懒**
6. **上下文过长时记录进度到 PROGRESS.md**
7. **定期审查 MCP 配置 - 避免上下文浪费**

---

**记住**: 这个文件是项目的宪法。所有 Agent（主 Agent 和 Subagent）都必须遵守这些规则。
