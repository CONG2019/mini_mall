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
    order: { findMany: vi.fn(), count: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "admin-1", name: "Admin", email: "admin@test.com", role: "admin",
  }),
}))

import { GET } from "@/app/api/admin/orders/route"

describe("GET /api/admin/orders", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回订单列表和分页", async () => {
    prismaMock.order.findMany.mockResolvedValue([
      { id: "o1", status: "pending", user: { name: "Test" }, items: [] },
    ])
    prismaMock.order.count.mockResolvedValue(1)

    const req = new Request("http://localhost/api/admin/orders") as any
    const res = await GET(req)
    const json = await res.json()
    expect(json.data).toHaveLength(1)
    expect(json.pagination.total).toBe(1)
  })

  it("按状态筛选", async () => {
    prismaMock.order.findMany.mockResolvedValue([])
    prismaMock.order.count.mockResolvedValue(0)

    const req = new Request("http://localhost/api/admin/orders?status=paid") as any
    await GET(req)

    const callArgs = prismaMock.order.findMany.mock.calls[0][0]
    expect(callArgs.where.status).toBe("paid")
  })
})
