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
    cartItem: { findMany: vi.fn() },
    order: { findMany: vi.fn() },
    $transaction: vi.fn(),
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "user-1", name: "Test", email: "test@test.com", role: "user",
  }),
}))

import { POST, GET } from "@/app/api/orders/route"

describe("POST /api/orders", () => {
  beforeEach(() => vi.clearAllMocks())

  it("购物车为空返回 400", async () => {
    prismaMock.cartItem.findMany.mockResolvedValue([])

    const req = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ address: "地址", phone: "13800138000" }),
    }) as any

    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it("缺少地址返回 400", async () => {
    const req = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ address: "", phone: "13800138000" }),
    }) as any

    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it("手机号格式错误返回 400", async () => {
    const req = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ address: "地址", phone: "123" }),
    }) as any

    const res = await POST(req)
    expect(res.status).toBe(400)
  })
})

describe("GET /api/orders", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回订单列表", async () => {
    prismaMock.order.findMany.mockResolvedValue([
      { id: "o1", status: "pending", items: [] },
    ])

    const res = await GET()
    const json = await res.json()
    expect(json.orders).toHaveLength(1)
  })
})
