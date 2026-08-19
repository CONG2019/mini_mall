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
    product: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    category: { findUnique: vi.fn() },
    orderItem: { count: vi.fn() },
    cartItem: { deleteMany: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "admin-1", name: "Admin", email: "admin@test.com", role: "admin",
  }),
}))

import { GET, PUT, DELETE } from "@/app/api/admin/products/[id]/route"

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) } as any
}

describe("GET /api/admin/products/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回商品详情", async () => {
    prismaMock.product.findUnique.mockResolvedValue({
      id: "1", name: "iPhone", category: { name: "手机" },
    })

    const req = new Request("http://localhost/api/admin/products/1") as any
    const res = await GET(req, makeParams("1"))
    const json = await res.json()
    expect(json.data.name).toBe("iPhone")
  })

  it("商品不存在返回 404", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null)

    const req = new Request("http://localhost/api/admin/products/999") as any
    const res = await GET(req, makeParams("999"))
    expect(res.status).toBe(404)
  })
})

describe("PUT /api/admin/products/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("更新商品成功", async () => {
    prismaMock.product.findUnique
      .mockResolvedValueOnce({ id: "1", slug: "old-slug" })
      .mockResolvedValueOnce(null)
    prismaMock.category.findUnique.mockResolvedValue({ id: "cat-1" })
    prismaMock.product.update.mockResolvedValue({
      id: "1", name: "Updated", category: { name: "手机" },
    })

    const req = new Request("http://localhost/api/admin/products/1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Updated", slug: "new-slug", description: "d", price: 999, categoryId: "cat-1",
      }),
    }) as any

    const res = await PUT(req, makeParams("1"))
    const json = await res.json()
    expect(json.data.name).toBe("Updated")
  })

  it("商品不存在返回 404", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null)

    const req = new Request("http://localhost/api/admin/products/999", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Test", slug: "t", description: "d", price: 100, categoryId: "c1",
      }),
    }) as any

    const res = await PUT(req, makeParams("999"))
    expect(res.status).toBe(404)
  })
})

describe("DELETE /api/admin/products/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("删除商品成功", async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: "1" })
    prismaMock.orderItem.count.mockResolvedValue(0)
    prismaMock.cartItem.deleteMany.mockResolvedValue(undefined)
    prismaMock.product.delete.mockResolvedValue(undefined)

    const req = new Request("http://localhost/api/admin/products/1", { method: "DELETE" }) as any
    const res = await DELETE(req, makeParams("1"))
    const json = await res.json()
    expect(json.message).toBe("删除成功")
  })

  it("商品不存在返回 404", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null)

    const req = new Request("http://localhost/api/admin/products/999", { method: "DELETE" }) as any
    const res = await DELETE(req, makeParams("999"))
    expect(res.status).toBe(404)
  })

  it("商品被订单引用返回 400", async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: "1" })
    prismaMock.orderItem.count.mockResolvedValue(3)

    const req = new Request("http://localhost/api/admin/products/1", { method: "DELETE" }) as any
    const res = await DELETE(req, makeParams("1"))
    expect(res.status).toBe(400)
  })
})
