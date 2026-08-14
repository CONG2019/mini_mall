# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Mini Mall — 轻量级微型电商项目（Next.js 全栈一体化）

### Tech Stack
- **Framework**: Next.js 16.3.1 (App Router)
- **Language**: TypeScript 5.x
- **Styling**: Tailwind CSS 4.x + shadcn/ui
- **Database**: SQLite via Prisma 6.19.3
- **Auth**: 自建 JWT (bcryptjs + jsonwebtoken)
- **State**: zustand（购物车）
- **UI Components**: lucide-react, sonner, react-hook-form, zod

### Key Commands
```bash
npm run dev        # 启动开发服务器 (localhost:3000)
npm run build      # 构建生产版本
npm start          # 启动生产服务器
npm run lint       # ESLint 检查
npx prisma generate   # 生成 Prisma Client
npx prisma migrate dev  # 创建并应用数据库迁移
npx prisma studio      # 打开 Prisma 数据浏览器
npx shadcn add <component>  # 添加 shadcn/ui 组件
```

## Project Structure

```
mini_mall/
├── prisma/
│   ├── schema.prisma      # 数据模型定义
│   ├── migrations/        # 数据库迁移文件
│   └── dev.db             # SQLite 数据库文件
├── src/
│   ├── app/               # Next.js App Router
│   │   ├── (auth)/        # 登录/注册页
│   │   ├── (shop)/        # 商城页面
│   │   ├── admin/         # 管理后台
│   │   └── api/           # API Routes
│   ├── components/        # 共享组件
│   ├── lib/               # 工具函数
│   └── types/             # TypeScript 类型定义
├── public/                # 静态资源
├── docker-compose.yml     # Docker 编排
└── Dockerfile             # 镜像构建
```

## Architecture Notes

### Data Models (Prisma + SQLite)
- **User**: 用户（role: user/admin, discount/totalSpent 会员等级字段）
- **Product**: 商品（关联 Category）
- **Category**: 分类
- **CartItem**: 购物车项（用户-商品唯一约束）
- **Order**: 订单（subtotal/discount/total 三段式价格，status 状态机）
- **OrderItem**: 订单项（价格快照）

### Member Level System
累计消费门槛：8000 → 9.8折 | 80000 → 9.5折 | 800000 → 9折
计算逻辑在 `src/lib/member.ts` 中。

### Auth Pattern
自建 JWT 认证，`src/lib/auth.ts` 提供 sign/verify 工具函数。Token 存储在 httpOnly Cookie 中。API Routes 通过中间件函数校验身份。

### API Route Pattern
所有 API 放在 `src/app/api/` 下，每个路由用一个 `route.ts` 文件，通过 `auth.ts` 中的 `getAuthUser()` 获取当前用户。

## Docker Deployment
- Dockerfile：Next.js 多阶段构建
- docker-compose.yml：定义 app + 数据卷挂载（SQLite 持久化）
- 端口映射 3000:3000

<!-- superpowers-zh:begin (do not edit between these markers) -->
# Superpowers-ZH 中文增强版

本项目已安装 superpowers-zh 技能框架（20 个 skills）。

## 核心规则

1. **收到任务时，先检查是否有匹配的 skill** — 哪怕只有 1% 的可能性也要检查
2. **设计先于编码** — 收到功能需求时，先用 brainstorming skill 做需求分析
3. **测试先于实现** — 写代码前先写测试（TDD）
4. **验证先于完成** — 声称完成前必须运行验证命令

## 可用 Skills

Skills 位于 `.claude/skills/` 目录，每个 skill 有独立的 `SKILL.md` 文件。

- **brainstorming**: 在任何创造性工作之前必须使用此技能——创建功能、构建组件、添加功能或修改行为。在实现之前先探索用户意图、需求和设计。
- **chinese-code-review**: 中文 review 沟通参考——话术模板、分级标注（必须修复/建议修改/仅供参考）、国内团队常见反模式应对。仅在用户显式 /chinese-code-review 时调用，不要根据上下文自动触发。
- **chinese-commit-conventions**: 中文 commit 与 changelog 配置参考——Conventional Commits 中文适配、commitlint/husky/commitizen 中文模板、conventional-changelog 中文配置。仅在用户显式 /chinese-commit-conventions 时调用，不要根据上下文自动触发。
- **chinese-documentation**: 中文文档排版参考——中英文空格、全半角标点、术语保留、链接格式、中文文案排版指北约定。仅在用户显式 /chinese-documentation 时调用，不要根据上下文自动触发。
- **chinese-git-workflow**: 国内 Git 平台配置参考——Gitee、Coding.net、极狐 GitLab、CNB 的 SSH/HTTPS/凭据/CI 接入差异与镜像同步配置。仅在用户显式 /chinese-git-workflow 时调用，不要根据上下文自动触发。
- **dispatching-parallel-agents**: 当面对 2 个以上可以独立进行、无共享状态或顺序依赖的任务时使用
- **executing-plans**: 当你有一份书面实现计划需要在单独的会话中执行，并设有审查检查点时使用
- **finishing-a-development-branch**: 当实现完成、所有测试通过、需要决定如何集成这份工作时使用
- **mcp-builder**: MCP 服务器构建方法论 — 系统化构建生产级 MCP 工具，让 AI 助手连接外部能力
- **receiving-code-review**: 收到代码审查反馈后、实施建议之前使用，尤其当反馈不明确或技术上有疑问时——需要技术严谨性和验证，而非敷衍附和或盲目执行
- **requesting-code-review**: 完成任务、实现重要功能或合并前使用，用于验证工作成果是否符合要求
- **subagent-driven-development**: 当在当前会话中执行包含独立任务的实现计划时使用
- **systematic-debugging**: 遇到任何 bug、测试失败或异常行为时使用，在提出修复方案之前执行
- **test-driven-development**: 在实现任何功能或修复 bug 时使用，在编写实现代码之前
- **using-git-worktrees**: 当需要开始与当前工作区隔离的功能开发，或在执行实现计划之前使用——通过原生工具或 git worktree 回退机制确保隔离工作区存在
- **using-superpowers**: 在开始任何对话时使用——确立如何查找和使用技能，要求在任何响应（包括澄清性问题）之前调用 Skill 工具
- **verification-before-completion**: 在宣称工作完成、已修复或测试通过之前使用，在提交或创建 PR 之前——必须运行验证命令并确认输出后才能声称成功；始终用证据支撑断言
- **workflow-runner**: 在 Claude Code / OpenClaw / Cursor 中直接运行 agency-orchestrator YAML 工作流——无需 API key，使用当前会话的 LLM 作为执行引擎。当用户提供 .yaml 工作流文件或要求多角色协作完成任务时触发。
- **writing-plans**: 当你有规格说明或需求用于多步骤任务时使用，在动手写代码之前
- **writing-skills**: 当创建新技能、编辑现有技能或在部署前验证技能是否有效时使用

## 如何使用

当任务匹配某个 skill 时，使用 `Skill` 工具加载对应 skill 并严格遵循其流程。绝不要用 Read 工具读取 SKILL.md 文件。

如果你认为哪怕只有 1% 的可能性某个 skill 适用于你正在做的事情，你必须调用该 skill 检查。
<!-- superpowers-zh:end -->
