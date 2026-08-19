---
name: unit-testing
description: Use when the user asks to write tests, create unit tests, run tests, check test coverage, or get a test report for any code in the project
---

# 单元测试

## 概述

为项目代码自动生成单元测试、执行测试并输出测试报告。基于 Vitest + React Testing Library + jsdom。

## 何时使用

- 用户要求"写测试"、"单元测试"、"测试这个函数"
- 用户要求运行测试或查看测试结果
- 用户要求测试覆盖率报告
- 完成一个功能模块后需要验证正确性

## 测试框架

```bash
npm test              # 运行所有测试（单次）
npm run test:watch    # 监听模式（改动自动重跑）
npm run test:coverage # 运行测试 + 覆盖率报告
```

配置文件：`vitest.config.ts`
测试目录：`src/__tests__/`

## 工作流程

### 1. 分析目标代码

读取待测文件，识别：
- **纯函数**（输入→输出，无副作用）→ 直接测试返回值
- **有副作用的函数**（写数据库、发请求）→ mock 外部依赖
- **React 组件** → 用 React Testing Library 渲染并交互
- **API Route** → 模拟 Request 对象测试

### 2. 生成测试用例

每个函数/组件至少覆盖：

| 类型 | 说明 | 示例 |
|------|------|------|
| 正常路径 | 典型输入得到期望输出 | `calcDiscount(8000)` → `0.98` |
| 边界值 | 刚好等于阈值 | `calcDiscount(80000)` → `0.95` |
| 空/零值 | 空数组、0、null、空字符串 | `calcDiscount(0)` → `1.0` |
| 异常输入 | 负数、超大值、非法类型 | `calcDiscount(-100)` → `1.0` |

### 3. 文件命名与位置

```
src/__tests__/
├── lib/
│   ├── member.test.ts        # 对应 src/lib/member.ts
│   └── order-utils.test.ts   # 对应 src/lib/order-utils.ts
├── components/
│   └── button.test.tsx       # 对应 src/components/button.tsx
└── api/
    └── orders.test.ts        # 对应 src/app/api/orders/route.ts
```

规则：
- 测试文件放在 `src/__tests__/` 下，保持与源码相同的子目录结构
- 文件名：`原文件名.test.ts`（或 `.test.tsx`）
- 导入路径用 `@/` 别名（与项目一致）

### 4. 运行并输出报告

测试跑完后，用以下格式输出：

```
测试报告
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ 通过: 12 个
❌ 失败:  2 个
📊 总计: 14 个

失败详情:
1. src/__tests__/lib/member.test.ts > calcDiscount > 负数返回原价
   期望: 1.0
   实际: 0.98
```

## 代码模式

### 纯函数测试

```typescript
import { describe, it, expect } from "vitest"
import { calcDiscount } from "@/lib/member"

describe("calcDiscount", () => {
  it("消费 8000 返回 9.8 折", () => {
    expect(calcDiscount(8000)).toBe(0.98)
  })
})
```

### React 组件测试

```typescript
import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Button } from "@/components/button"

describe("Button", () => {
  it("渲染文本", () => {
    render(<Button>点击</Button>)
    expect(screen.getByText("点击")).toBeInTheDocument()
  })

  it("点击触发回调", async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>点击</Button>)
    await userEvent.click(screen.getByText("点击"))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
```

### Mock 外部依赖

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest"

// mock Prisma
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}))

import { prisma } from "@/lib/prisma"

beforeEach(() => {
  vi.clearAllMocks()
})

it("查询用户", async () => {
  vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: 1, name: "test" })
  const user = await prisma.user.findUnique({ where: { id: 1 } })
  expect(user?.name).toBe("test")
})
```

## 常见错误

| 错误 | 原因 | 修复 |
|------|------|------|
| `Cannot find module '@/...'` | vitest.config.ts 没配 alias | 检查 `resolve.alias` 配置 |
| `ReferenceError: expect is not defined` | 没开 globals | vitest config 加 `globals: true` |
| 测试找不到文件 | 文件名或路径不对 | 确认 `include: ["src/**/*.test.{ts,tsx}"]` |
| 组件渲染报错 | 缺少 jsdom 环境 | 确认 `environment: "jsdom"` |
