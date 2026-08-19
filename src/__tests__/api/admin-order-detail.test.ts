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
    order: { findUnique: vi.fn(), update: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "admin-1", name: "Admin", email: "admin@test.com", role: "admin",
  }),
}))

import { GET, PATCH } from "@/app/api/admin/orders/[id]/route"

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) } as any
}

describe("GET /api/admin/orders/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回订单详情", async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      id: "o1", status: "pending", user: { name: "Test" }, items: [],
    })

    const req = new Request("http://localhost/api/admin/orders/o1") as any
    const res = await GET(req, makeParams("o1"))
    const json = await res.json()
    expect(json.data.id).toBe("o1")
  })

  it("订单不存在返回 404", async () => {
    prismaMock.order.findUnique.mockResolvedValue(null)

    const req = new Request("http://localhost/api/admin/orders/999") as any
    const res = await GET(req, makeParams("999"))
    expect(res.status).toBe(404)
  })
})

describe("PATCH /api/admin/orders/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("缺少状态参数返回 400", async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      id: "o1", status: "pending",
    })

    const req = new Request("http://localhost/api/admin/orders/o1", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    }) as any

    const res = await PATCH(req, makeParams("o1"))
    expect(res.status).toBe(400)
  })

  it("非法状态流转返回 400", async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      id: "o1", status: "completed",
    })

    const req = new Request("http://localhost/api/admin/orders/o1", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "pending" }),
    }) as any

    const res = await PATCH(req, makeParams("o1"))
    expect(res.status).toBe(400)
  })

  it("有效状态流转成功", async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      id: "o1", status: "pending", userId: "u1", total: 100,
    })
    prismaMock.order.update.mockResolvedValue({
      id: "o1", status: "paid", user: { name: "T" }, items: [],
    })

    const req = new Request("http://localhost/api/admin/orders/o1", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "paid" }),
    }) as any

    const res = await PATCH(req, makeParams("o1"))
    const json = await res.json()
    expect(json.data.status).toBe("paid")
  })
})
