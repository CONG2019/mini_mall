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
    product: { findUnique: vi.fn() },
    cartItem: { findMany: vi.fn(), upsert: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "user-1", name: "Test", email: "test@test.com", role: "user",
  }),
}))

import { POST, GET } from "@/app/api/cart/route"

describe("POST /api/cart", () => {
  beforeEach(() => vi.clearAllMocks())

  it("添加商品到购物车", async () => {
    prismaMock.product.findUnique.mockResolvedValue({
      id: "p1", name: "iPhone", stock: 10, isPublished: true,
    })
    prismaMock.cartItem.upsert.mockResolvedValue({ id: "c1", productId: "p1", quantity: 1 })

    const req = new Request("http://localhost/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ productId: "p1" }),
    }) as any

    const res = await POST(req)
    const json = await res.json()
    expect(json.cartItem).toBeDefined()
  })

  it("商品不存在返回 404", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null)

    const req = new Request("http://localhost/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ productId: "unknown" }),
    }) as any

    const res = await POST(req)
    expect(res.status).toBe(404)
  })

  it("库存不足返回 400", async () => {
    prismaMock.product.findUnique.mockResolvedValue({
      id: "p1", stock: 1, isPublished: true,
    })

    const req = new Request("http://localhost/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ productId: "p1", quantity: 5 }),
    }) as any

    const res = await POST(req)
    expect(res.status).toBe(400)
  })
})

describe("GET /api/cart", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回购物车列表", async () => {
    prismaMock.cartItem.findMany.mockResolvedValue([
      { id: "c1", product: { name: "iPhone" }, quantity: 1 },
    ])

    const res = await GET()
    const json = await res.json()
    expect(json.cartItems).toHaveLength(1)
  })
})
