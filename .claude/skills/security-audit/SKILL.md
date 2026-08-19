---
name: security-audit
description: 当用户要求安全审查、检查漏洞、说"安全检查"、"security audit"、"有没有安全问题"时使用
---

# 安全审查

## 概述

扫描代码中的安全隐患，覆盖敏感信息泄漏、注入漏洞、配置安全、权限控制等维度。

## 何时使用

- 用户说"安全审查"、"检查安全问题"、"有没有漏洞"
- 上线前的安全检查
- 代码审查中的安全维度

## 检查维度

### 1. 敏感信息泄漏

**扫描目标：**
- 硬编码的密码、密钥、token
- 代码中的数据库连接字符串
- API Key、Secret Key 明文出现
- 私钥、证书文件

**检查位置：**
- 源代码文件（`.ts`, `.tsx`, `.js`）
- 配置文件（`docker-compose.yml`, `*.config.ts`）
- 环境变量默认值（`process.env.XXX || "hardcoded"`）
- 注释中泄露的敏感信息

**常见问题模式：**
```typescript
// ❌ 密钥硬编码在代码中
const JWT_SECRET = "my-super-secret-key"

// ❌ 默认值包含弱密钥
const JWT_SECRET = process.env.JWT_SECRET || "mini-mall-secret-key"

// ❌ 数据库密码写在代码里
const db = createClient({ password: "admin123" })

// ❌ 注释中泄露密钥
// JWT 签名使用: sk-live-abc123def456
```

### 2. 注入漏洞

**SQL 注入（Prisma 项目重点）：**
```typescript
// ❌ 危险：直接拼接用户输入
prisma.$queryRaw`SELECT * FROM users WHERE email = ${userInput}`

// ✅ 安全：使用 Prisma 的参数化查询
prisma.user.findMany({ where: { email: userInput } })
```

**NoSQL 注入：**
```typescript
// ❌ 危险：用户输入直接作为查询条件
const user = await prisma.user.findFirst({
  where: JSON.parse(request.body) // 用户可注入任意查询条件
})

// ✅ 安全：明确指定查询字段
const { email } = await request.json()
const user = await prisma.user.findFirst({ where: { email } })
```

**命令注入：**
```typescript
// ❌ 危险：用户输入拼接到命令中
exec(`convert ${userInput} output.png`)

// ✅ 安全：使用参数化或白名单
execFile("convert", [safeInput, "output.png"])
```

**XSS（跨站脚本）：**
```tsx
// ❌ 危险：直接渲染用户输入
<div dangerouslySetInnerHTML={{ __html: userContent }} />

// ✅ 安全：React 默认转义，或使用 DOMPurify
<div>{userContent}</div>
```

### 3. 配置文件安全

**扫描文件：**
- `.env` / `.env.local` / `.env.production`
- `docker-compose.yml`
- `Dockerfile`
- `*.config.ts` / `*.config.js`
- `prisma/schema.prisma`

**检查项：**
| 检查项 | 风险等级 | 说明 |
|--------|---------|------|
| 弱密码/默认密码 | 🔴 高 | 使用 admin、123456 等弱密码 |
| 默认 JWT_SECRET | 🔴 高 | 使用 "change-this" 等占位符 |
| 数据库暴露 | 🔴 高 | SQLite 文件路径可预测 |
| 调试信息泄漏 | 🟡 中 | 生产环境开启 debug 日志 |
| CORS 配置过宽 | 🟡 中 | 允许任意域名访问 |
| Cookie 无 secure 标志 | 🟡 中 | HTTP 环境下 cookie 明文传输 |

**gitignore 检查：**
- `.env` 文件是否被 gitignore？
- `.env.local` / `.env.production` 是否被忽略？
- 是否有 `.env.example` 提供模板？

### 4. 认证与授权

**检查项：**
- 密码是否使用安全哈希（bcrypt/scrypt/argon2）而非 MD5/SHA1
- Session 是否使用 httpOnly + secure cookie
- JWT 是否设置了合理的过期时间
- API 路由是否做了身份验证
- 管理接口是否有角色校验
- 是否存在越权访问（水平越权：用户 A 能访问用户 B 的数据）

**常见问题：**
```typescript
// ❌ 密码用明文比较
if (inputPassword === user.password) { ... }

// ❌ 密码用 MD5
const hash = crypto.createHash('md5').update(password).digest('hex')

// ❌ Session cookie 没设 httpOnly
cookieStore.set("session", token, { httpOnly: false })

// ❌ 管理接口没校验角色
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return unauthorized()  // 只检查了登录，没检查 admin 角色
  // ...
}
```

### 5. 其他安全隐患

**速率限制：**
- 登录接口是否有防暴力破解？
- API 是否有请求频率限制？

**错误处理：**
- 错误响应是否泄漏了内部信息？（堆栈跟踪、数据库结构）
- `catch` 块是否返回了敏感的错误详情？

**依赖安全：**
- 是否有已知漏洞的依赖包？（`npm audit`）
- 依赖版本是否锁定？

**数据保护：**
- 敏感数据（密码、token）是否从 API 响应中排除？
- 日志中是否记录了敏感信息？

## 输出格式

```
安全审查报告
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📁 文件: src/lib/auth.ts

🔴 高风险:

1. 弱默认密钥
   位置: 第 6 行
   代码: const JWT_SECRET = process.env.JWT_SECRET || "mini-mall-secret-key"
   风险: 攻击者可猜测默认密钥伪造 JWT
   修复: 移除默认值，启动时检查环境变量是否存在

🟡 中风险:

2. Session cookie 缺少 secure 标志（生产环境）
   位置: 第 38 行
   代码: secure: process.env.NODE_ENV === "production"
   说明: 开发环境未设置 secure，本地测试无影响，
         但需确保生产环境 NODE_ENV 正确

🟢 低风险:

3. 密码最小长度仅 6 位
   位置: register/route.ts 第 15 行
   建议: 考虑提高到 8 位以增强安全性

✅ 安全项:
- 密码使用 bcrypt 哈希（盐值轮数 12）✓
- Session 使用 httpOnly cookie ✓
- Prisma 使用参数化查询 ✓
- 用户密码未出现在 API 响应中 ✓

总结:
🔴 高风险: 1 项
🟡 中风险: 1 项
🟢 低风险: 1 项
✅ 通过: 4 项
```

## 检查流程

1. 确定检查范围（文件/目录/整个项目）
2. 扫描敏感信息泄漏（grep 密码/密钥模式）
3. 检查注入漏洞（分析数据流）
4. 审查配置文件安全
5. 验证认证授权逻辑
6. 运行 `npm audit` 检查依赖
7. 输出安全审查报告

## 快速扫描命令

```bash
# 扫描硬编码的密钥/密码
grep -rn "password\|secret\|api_key\|token" --include="*.ts" --include="*.tsx" src/

# 检查 .env 是否被 gitignore
git check-ignore .env

# 检查依赖漏洞
npm audit

# 扫描 TODO/FIXME 中的安全相关项
grep -rn "TODO\|FIXME\|HACK\|XXX" --include="*.ts" src/ | grep -i "secur\|auth\|password\|token"
```
