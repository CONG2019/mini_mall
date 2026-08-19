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
    order: { findFirst: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "user-1", name: "Test", email: "test@test.com", role: "user",
  }),
}))

import { GET, PUT } from "@/app/api/orders/[id]/route"

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) } as any
}

describe("GET /api/orders/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回订单详情", async () => {
    prismaMock.order.findFirst.mockResolvedValue({
      id: "o1", userId: "user-1", status: "pending", items: [],
    })

    const req = new Request("http://localhost/api/orders/o1") as any
    const res = await GET(req, makeParams("o1"))
    const json = await res.json()
    expect(json.order.id).toBe("o1")
  })

  it("订单不存在返回 404", async () => {
    prismaMock.order.findFirst.mockResolvedValue(null)

    const req = new Request("http://localhost/api/orders/999") as any
    const res = await GET(req, makeParams("999"))
    expect(res.status).toBe(404)
  })
})

describe("PUT /api/orders/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("非法状态流转返回 400", async () => {
    prismaMock.order.findFirst.mockResolvedValue({
      id: "o1", userId: "user-1", status: "completed", items: [],
    })

    const req = new Request("http://localhost/api/orders/o1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "pending" }),
    }) as any

    const res = await PUT(req, makeParams("o1"))
    expect(res.status).toBe(400)
  })
})
