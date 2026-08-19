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
    cartItem: { findFirst: vi.fn(), update: vi.fn(), delete: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "user-1", name: "Test", email: "test@test.com", role: "user",
  }),
}))

import { PUT, DELETE } from "@/app/api/cart/[id]/route"

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) } as any
}

describe("PUT /api/cart/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("修改购物车数量", async () => {
    prismaMock.cartItem.findFirst.mockResolvedValue({
      id: "c1", userId: "user-1", product: { stock: 10 },
    })
    prismaMock.cartItem.update.mockResolvedValue({ id: "c1", quantity: 3 })

    const req = new Request("http://localhost/api/cart/c1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ quantity: 3 }),
    }) as any

    const res = await PUT(req, makeParams("c1"))
    const json = await res.json()
    expect(json.cartItem.quantity).toBe(3)
  })

  it("数量小于 1 返回 400", async () => {
    const req = new Request("http://localhost/api/cart/c1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ quantity: 0 }),
    }) as any

    const res = await PUT(req, makeParams("c1"))
    expect(res.status).toBe(400)
  })

  it("购物车项不存在返回 404", async () => {
    prismaMock.cartItem.findFirst.mockResolvedValue(null)

    const req = new Request("http://localhost/api/cart/c1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ quantity: 2 }),
    }) as any

    const res = await PUT(req, makeParams("c1"))
    expect(res.status).toBe(404)
  })
})

describe("DELETE /api/cart/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("删除购物车项", async () => {
    prismaMock.cartItem.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" })
    prismaMock.cartItem.delete.mockResolvedValue(undefined)

    const req = new Request("http://localhost/api/cart/c1", { method: "DELETE" }) as any
    const res = await DELETE(req, makeParams("c1"))
    const json = await res.json()
    expect(json.message).toBe("已删除")
  })

  it("购物车项不存在返回 404", async () => {
    prismaMock.cartItem.findFirst.mockResolvedValue(null)

    const req = new Request("http://localhost/api/cart/c1", { method: "DELETE" }) as any
    const res = await DELETE(req, makeParams("c1"))
    expect(res.status).toBe(404)
  })
})
