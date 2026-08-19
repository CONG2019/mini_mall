import { describe, it, expect, vi, beforeEach } from "vitest"

// ─── 使用 vi.hoisted 创建所有 mock 变量 ──────────────────────
const { mockGet, mockSet, mockDelete, prismaMock } = vi.hoisted(() => ({
  mockGet: vi.fn().mockReturnValue({ value: "existing-token" }),
  mockSet: vi.fn(),
  mockDelete: vi.fn(),
  prismaMock: { user: { findUnique: vi.fn() } },
}))

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: mockGet,
    set: mockSet,
    delete: mockDelete,
  }),
}))

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("jsonwebtoken", () => ({
  default: {
    sign: vi.fn().mockReturnValue("mock-token"),
    verify: vi.fn().mockReturnValue({ userId: "user-1", role: "user" }),
  },
}))

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn().mockResolvedValue("hashed-pwd"),
    compare: vi.fn().mockResolvedValue(true),
  },
}))

// ─── 导入被测模块 ──────────────────────────────────────────
import { hashPassword, verifyPassword, setSession, getSession, getCurrentUser, clearSession } from "@/lib/auth"

describe("auth", () => {
  beforeEach(() => vi.clearAllMocks())

  describe("hashPassword", () => {
    it("返回哈希后的密码", async () => {
      const result = await hashPassword("mypassword")
      expect(result).toBe("hashed-pwd")
    })
  })

  describe("verifyPassword", () => {
    it("验证密码返回 true", async () => {
      const result = await verifyPassword("mypassword", "hashed-pwd")
      expect(result).toBe(true)
    })
  })

  describe("setSession", () => {
    it("写入 cookie", async () => {
      await setSession("user-1", "user")
      expect(mockSet).toHaveBeenCalled()
    })
  })

  describe("getSession", () => {
    it("从 cookie 解析 session", async () => {
      const session = await getSession()
      expect(session).toEqual({ userId: "user-1", role: "user" })
    })

    it("无 cookie 返回 null", async () => {
      mockGet.mockReturnValue(undefined)
      const session = await getSession()
      expect(session).toBeNull()
    })

    it("无效 token 返回 null", async () => {
      const jwt = await import("jsonwebtoken")
      vi.mocked(jwt.default.verify).mockImplementation(() => { throw new Error("bad") })
      const session = await getSession()
      expect(session).toBeNull()
    })
  })

  describe("getCurrentUser", () => {
    it("未登录返回 null", async () => {
      mockGet.mockReturnValue(undefined)
      const user = await getCurrentUser()
      expect(user).toBeNull()
    })
  })

  describe("clearSession", () => {
    it("删除 cookie", async () => {
      await clearSession()
      expect(mockDelete).toHaveBeenCalled()
    })
  })
})
