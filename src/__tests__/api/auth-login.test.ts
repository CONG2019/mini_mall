import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: vi.fn().mockReturnValue({ value: "token" }),
    set: vi.fn(),
    delete: vi.fn(),
  }),
}))

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  verifyPassword: vi.fn().mockResolvedValue(true),
  setSession: vi.fn().mockResolvedValue(undefined),
  getCurrentUser: vi.fn().mockResolvedValue(null),
  hashPassword: vi.fn().mockResolvedValue("hashed"),
}))

import { POST } from "@/app/api/auth/login/route"
import { verifyPassword, setSession } from "@/lib/auth"

function makeReq(body: unknown) {
  return new Request("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as any
}

describe("POST /api/auth/login", () => {
  beforeEach(() => vi.clearAllMocks())

  it("登录成功返回用户信息", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "1", name: "Test", email: "test@test.com", password: "hashed", role: "user",
    })

    const res = await POST(makeReq({ email: "test@test.com", password: "123456" }))
    const json = await res.json()

    expect(json.user.email).toBe("test@test.com")
    expect(setSession).toHaveBeenCalled()
  })

  it("缺少参数返回 400", async () => {
    const res = await POST(makeReq({ email: "" }))
    expect(res.status).toBe(400)
  })

  it("用户不存在返回 401", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null)
    const res = await POST(makeReq({ email: "no@test.com", password: "123" }))
    expect(res.status).toBe(401)
  })

  it("密码错误返回 401", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "1", email: "test@test.com", password: "hashed",
    })
    vi.mocked(verifyPassword).mockResolvedValue(false as any)

    const res = await POST(makeReq({ email: "test@test.com", password: "wrong" }))
    expect(res.status).toBe(401)
  })
})
