import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: vi.fn().mockReturnValue(undefined),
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
  hashPassword: vi.fn().mockResolvedValue("hashed-pwd"),
  setSession: vi.fn().mockResolvedValue(undefined),
  getCurrentUser: vi.fn().mockResolvedValue(null),
  verifyPassword: vi.fn().mockResolvedValue(true),
}))

import { POST } from "@/app/api/auth/register/route"

function makeReq(body: unknown) {
  return new Request("http://localhost/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as any
}

describe("POST /api/auth/register", () => {
  beforeEach(() => vi.clearAllMocks())

  it("注册成功返回 201", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null)
    prismaMock.user.create.mockResolvedValue({
      id: "1", name: "newuser", email: "new@test.com", role: "user",
    })

    const res = await POST(makeReq({ name: "newuser", email: "new@test.com", password: "123456" }))
    const json = await res.json()

    expect(res.status).toBe(201)
    expect(json.user.email).toBe("new@test.com")
  })

  it("缺少邮箱返回 400", async () => {
    const res = await POST(makeReq({ password: "123456" }))
    expect(res.status).toBe(400)
  })

  it("密码不足 6 位返回 400", async () => {
    const res = await POST(makeReq({ email: "a@b.com", password: "123" }))
    expect(res.status).toBe(400)
  })

  it("邮箱格式错误返回 400", async () => {
    const res = await POST(makeReq({ email: "not-email", password: "123456" }))
    expect(res.status).toBe(400)
  })

  it("邮箱已注册返回 409", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "1", email: "exist@test.com" })
    const res = await POST(makeReq({ email: "exist@test.com", password: "123456" }))
    expect(res.status).toBe(409)
  })
})
