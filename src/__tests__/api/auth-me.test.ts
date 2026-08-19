import { describe, it, expect, vi, beforeEach } from "vitest"

const { mockCurrentUser } = vi.hoisted(() => ({
  mockCurrentUser: vi.fn(),
}))
vi.mock("@/lib/auth", () => ({
  getCurrentUser: mockCurrentUser,
}))

import { GET } from "@/app/api/auth/me/route"

describe("GET /api/auth/me", () => {
  beforeEach(() => vi.clearAllMocks())

  it("已登录返回用户信息", async () => {
    mockCurrentUser.mockResolvedValue({
      id: "1", name: "Test", email: "test@test.com", role: "user",
    })

    const res = await GET()
    const json = await res.json()

    expect(json.user).not.toBeNull()
    expect(json.user.email).toBe("test@test.com")
  })

  it("未登录返回 401", async () => {
    mockCurrentUser.mockResolvedValue(null)

    const res = await GET()
    expect(res.status).toBe(401)
  })
})
