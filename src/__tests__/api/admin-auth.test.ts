import { describe, it, expect, vi, beforeEach } from "vitest"

const { mockCurrentUser } = vi.hoisted(() => ({
  mockCurrentUser: vi.fn(),
}))
vi.mock("@/lib/auth", () => ({
  getCurrentUser: mockCurrentUser,
}))

import { requireAdmin } from "@/app/api/admin/auth"

describe("requireAdmin", () => {
  beforeEach(() => vi.clearAllMocks())

  it("未登录返回 401", async () => {
    mockCurrentUser.mockResolvedValue(null)

    const result = await requireAdmin()
    expect(result.user).toBeNull()
    expect(result.error).not.toBeNull()
    const json = await result.error!.json()
    expect(json.error).toBe("请先登录")
  })

  it("非管理员返回 403", async () => {
    mockCurrentUser.mockResolvedValue({
      id: "1", name: "User", email: "user@test.com", role: "user",
      discount: 1.0, totalSpent: 0, createdAt: new Date(),
    })

    const result = await requireAdmin()
    expect(result.user).toBeNull()
    expect(result.error).not.toBeNull()
    const json = await result.error!.json()
    expect(json.error).toBe("无权限访问")
  })

  it("管理员返回用户对象", async () => {
    const admin = {
      id: "1", name: "Admin", email: "admin@test.com", role: "admin",
      discount: 1.0, totalSpent: 0, createdAt: new Date(),
    }
    mockCurrentUser.mockResolvedValue(admin)

    const result = await requireAdmin()
    expect(result.user).toEqual(admin)
    expect(result.error).toBeNull()
  })
})
