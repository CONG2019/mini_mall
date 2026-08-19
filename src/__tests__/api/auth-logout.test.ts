import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/auth", () => ({
  clearSession: vi.fn().mockResolvedValue(undefined),
}))

import { POST } from "@/app/api/auth/logout/route"

describe("POST /api/auth/logout", () => {
  beforeEach(() => vi.clearAllMocks())

  it("退出登录成功", async () => {
    const res = await POST()
    const json = await res.json()
    expect(json.message).toBe("已退出登录")
  })
})
