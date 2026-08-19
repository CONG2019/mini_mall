import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import { cookies } from "next/headers"
import { prisma } from "./prisma"

const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET 环境变量未配置，请在 .env 中设置")
}
const SESSION_COOKIE = "session"
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 // 7 天

interface SessionPayload {
  userId: string
  role: string
}

// ─── 密码工具 ───────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// ─── Session 管理 ───────────────────────────────────────────

/**
 * 将用户信息写入 httponly cookie（JWT 签名）
 */
export async function setSession(userId: string, role: string) {
  const token = jwt.sign({ userId, role } satisfies SessionPayload, JWT_SECRET, {
    expiresIn: "7d",
  })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  })
}

/**
 * 从 Cookie 读取当前 session（解码 JWT，不查库）
 * 未登录或 token 无效返回 null
 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null

  try {
    const payload = jwt.verify(token, JWT_SECRET) as SessionPayload
    return { userId: payload.userId, role: payload.role }
  } catch {
    return null
  }
}

/**
 * 获取当前用户的完整信息（查库）
 * 未登录返回 null
 */
export async function getCurrentUser() {
  const session = await getSession()
  if (!session) return null

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      discount: true,
      totalSpent: true,
      createdAt: true,
    },
  })

  return user
}

/**
 * 清除 session cookie（退出登录）
 */
export async function clearSession() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}
