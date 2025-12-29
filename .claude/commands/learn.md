# /learn - 代码库学习命令

全面扫描和分析整个代码库，生成详细的学习报告和下一步开发计划。

## 执行步骤

### 1. 项目概览扫描
- 读取 `ROADMAP.md` - 了解项目规划
- 读取 `.claude/CLAUDE.md` - 理解项目规范
- 读取 `.claude/docs/specs/` - 查看所有设计规范
- 读取 `.claude/docs/architecture/` - 了解架构决策

### 2. Backend 代码分析
扫描 `backend/` 目录：
```bash
# 列出所有 Python 文件
find backend/app -name "*.py" | grep -v __pycache__
find backend/tests -name "*.py" | grep -v __pycache__
```

分析内容：
- **API 端点**：`backend/app/api/` - 识别所有已实现的 API
- **服务层**：`backend/app/services/` - 核心业务逻辑
- **数据模型**：`backend/app/models/` - 数据结构定义
- **测试覆盖**：`backend/tests/` - 测试覆盖率和测试类型

对每个文件：
- 读取内容
- 提取主要类/函数
- 识别依赖关系
- 检查是否有 TODO/FIXME 注释

### 3. Frontend 代码分析
扫描 `frontend/src/` 目录：
```bash
# 列出所有 TypeScript/React 文件
find frontend/src -name "*.tsx" -o -name "*.ts" | grep -v node_modules
```

分析内容：
- **页面**：`frontend/src/app/` - Next.js App Router 页面
- **组件**：`frontend/src/components/` - React 组件
- **样式**：`frontend/src/styles/` - CSS Modules（检查 Rams 设计合规性）
- **类型定义**：`frontend/src/types/` - TypeScript 类型
- **测试覆盖**：`frontend/__tests__/` - 组件测试

对每个组件：
- 读取内容
- 提取 props 接口
- 识别状态管理方式
- 检查样式是否符合 Rams 原则

### 4. 配置和基础设施分析
- **依赖管理**：
  - `backend/requirements.txt` 或 `pyproject.toml`
  - `frontend/package.json`
- **环境配置**：
  - `.env.example`
  - `frontend/.env.local.example`
- **构建和部署**：
  - `Dockerfile`（backend/frontend）
  - `docker-compose.yml`
  - `.github/workflows/`（如果有）

### 5. 测试覆盖率检查
运行测试并获取覆盖率：
```bash
# Backend
cd backend && pytest --cov=app --cov-report=term-missing

# Frontend
cd frontend && npm test -- --coverage --watchAll=false
```

### 6. 功能完成度矩阵
对比 ROADMAP.md 中的规划，生成功能矩阵：
- ✅ 已完成
- 🚧 进行中
- ❌ 未开始
- 🐛 有 bug/待修复

### 7. 生成学习报告
将分析结果写入 `.claude/docs/learning/codebase-report-{date}.md`：

```markdown
# 代码库学习报告 - {date}

## 📊 项目概览
- **项目名称**: Signal Paper Analysis
- **技术栈**: FastAPI + Next.js + NetworkX + react-force-graph-2d
- **代码统计**:
  - Backend: X Python files, Y lines of code
  - Frontend: X TypeScript files, Y lines of code
  - Test Coverage: Backend X%, Frontend Y%

## 🏗️ 架构分析

### Backend 架构
- **框架**: FastAPI {version}
- **核心服务**:
  - [列出所有 services]
- **API 端点**:
  - [列出所有 endpoints 及其功能]
- **关键依赖**:
  - [列出主要依赖库及用途]

### Frontend 架构
- **框架**: Next.js {version} (App Router)
- **核心组件**:
  - [列出所有组件及其职责]
- **页面路由**:
  - [列出所有页面]
- **状态管理**:
  - [描述状态管理方案]

## ✅ 功能完成度

### Phase 0: 基础设施 ✅
- [x] Docker 配置
- [x] 项目结构搭建
- [x] 测试框架配置

### Phase 1: 论文搜索与展示 🚧
- [x] OpenAlex API 集成
- [ ] 搜索界面优化
- [ ] 错误处理完善

### Phase 2: 引用网络构建 ❌
- [ ] NetworkX 图构建
- [ ] 社区检测算法
- [ ] 中心性分析

### Phase 3: 可视化 ❌
- [ ] react-force-graph-2d 集成
- [ ] 交互式节点操作
- [ ] 布局算法优化

## 🧪 测试现状

### Backend 测试
- **覆盖率**: X%
- **测试文件**:
  - [列出所有测试文件]
- **待补充**:
  - [列出缺失的测试]

### Frontend 测试
- **覆盖率**: X%
- **测试文件**:
  - [列出所有测试文件]
- **待补充**:
  - [列出缺失的测试]

## 🎨 设计合规性检查

### Rams 设计原则遵守情况
- **颜色使用**: ✅/❌
  - [检查是否只使用白/灰/橙色]
- **禁止元素**: ✅/❌
  - 渐变: [有/无]
  - 阴影: [有/无]
- **布局**: ✅/❌
  - 网格系统: [有/无]
  - 留白充足: [是/否]

## 🐛 已知问题

[从代码 TODO/FIXME 注释和 GitHub issues 中提取]

1. **{文件名}:{行号}**
   - 问题描述
   - 优先级: High/Medium/Low

## 📝 代码质量观察

### 优点
- [列出代码中的好实践]

### 改进点
- [列出可以改进的地方]

### 技术债务
- [列出技术债务项]

## 🚀 下一步开发计划

基于当前进度和 ROADMAP.md，建议的开发优先级：

### 🔥 立即执行（P0）
1. **[功能名称]**
   - 原因: [为什么优先]
   - 预估工作量: [简单描述，不估时间]
   - 依赖: [前置条件]

### 📌 近期执行（P1）
1. **[功能名称]**
   - 原因: [为什么重要]
   - 预估工作量: [简单描述]

### 💡 未来考虑（P2）
1. **[功能名称]**
   - 原因: [为什么可以延后]

## 🔗 关键文件索引

### 核心配置
- `.claude/CLAUDE.md` - 项目宪法
- `ROADMAP.md` - 产品路线图
- `.claude/docs/specs/` - 设计规范

### Backend 核心
- `backend/app/main.py` - 应用入口
- `backend/app/api/` - API 路由
- `backend/app/services/` - 业务逻辑

### Frontend 核心
- `frontend/src/app/page.tsx` - 首页
- `frontend/src/components/` - 组件库

## 📚 学习建议

对于新加入的开发者，建议学习顺序：

1. **第一步**: 阅读 `.claude/CLAUDE.md` 理解项目规范
2. **第二步**: 运行测试，确保环境正常
3. **第三步**: 从 [核心文件] 开始阅读代码
4. **第四步**: 尝试实现一个小功能（建议: [具体功能]）

## 🔄 下次更新

建议每周或每次重大功能完成后运行 `/learn` 更新此报告。

---

生成时间: {timestamp}
命令版本: v1.0
```

## 使用方式

```bash
# 完整分析
/learn

# 只分析 backend
/learn backend

# 只分析 frontend
/learn frontend

# 生成下一步计划（跳过详细代码分析）
/learn --plan-only
```

## 输出位置

- 学习报告: `.claude/docs/learning/codebase-report-{YYYY-MM-DD}.md`
- 功能矩阵: `.claude/docs/learning/feature-matrix.md`
- 开发计划: `.claude/docs/learning/next-steps-plan.md`

## 注意事项

1. **全面但高效**：不需要逐行读每个文件，重点关注：
   - 公共 API 和接口
   - 核心业务逻辑
   - 架构模式
   - 测试覆盖

2. **对比规范**：
   - 检查代码是否符合 CLAUDE.md 规范
   - 前端是否遵守 Rams 设计原则
   - 是否遵循 TDD 流程

3. **实用性**：
   - 生成的计划要具体可执行
   - 识别真实的技术债务
   - 不要泛泛而谈

4. **持续更新**：
   - 每次运行生成新报告（带时间戳）
   - 可以对比历史报告看进度

## 与其他命令的配合

- `/learn` → 了解现状
- `/init-feature` → 规划新功能
- `/catchup` → 查看最近变更
- `/review` → 代码审查
- `/analyze` → 深入技术分析
