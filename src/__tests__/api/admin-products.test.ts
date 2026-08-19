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
    product: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn(), create: vi.fn() },
    category: { findUnique: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "admin-1", name: "Admin", email: "admin@test.com", role: "admin",
  }),
}))

import { GET, POST } from "@/app/api/admin/products/route"

function makeReq(url: string, body?: unknown) {
  const init: RequestInit = { method: body ? "POST" : "GET" }
  if (body) {
    init.body = JSON.stringify(body)
    init.headers = { "content-type": "application/json" }
  }
  return new Request(url, init) as any
}

describe("GET /api/admin/products", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回商品列表和分页", async () => {
    prismaMock.product.findMany.mockResolvedValue([
      { id: "1", name: "iPhone", price: 999, category: { name: "手机" } },
    ])
    prismaMock.product.count.mockResolvedValue(1)

    const res = await GET(makeReq("http://localhost/api/admin/products"))
    const json = await res.json()
    expect(json.data).toHaveLength(1)
    expect(json.pagination.total).toBe(1)
  })
})

describe("POST /api/admin/products", () => {
  beforeEach(() => vi.clearAllMocks())

  it("创建商品成功", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null)
    prismaMock.category.findUnique.mockResolvedValue({ id: "cat-1", name: "手机" })
    prismaMock.product.create.mockResolvedValue({
      id: "1", name: "iPhone", slug: "iphone", category: { name: "手机" },
    })

    const res = await POST(makeReq("http://localhost/api/admin/products", {
      name: "iPhone", slug: "iphone", description: "desc", price: 999, categoryId: "cat-1",
    }))
    const json = await res.json()
    expect(res.status).toBe(201)
    expect(json.data.name).toBe("iPhone")
  })

  it("缺少必填字段返回 400", async () => {
    const res = await POST(makeReq("http://localhost/api/admin/products", { name: "" }))
    expect(res.status).toBe(400)
  })

  it("价格为负数返回 400", async () => {
    const res = await POST(makeReq("http://localhost/api/admin/products", {
      name: "Test", slug: "test", description: "d", price: -1, categoryId: "c1",
    }))
    expect(res.status).toBe(400)
  })

  it("slug 已存在返回 400", async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: "1", slug: "iphone" })

    const res = await POST(makeReq("http://localhost/api/admin/products", {
      name: "iPhone", slug: "iphone", description: "d", price: 999, categoryId: "c1",
    }))
    expect(res.status).toBe(400)
  })

  it("分类不存在返回 400", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null)
    prismaMock.category.findUnique.mockResolvedValue(null)

    const res = await POST(makeReq("http://localhost/api/admin/products", {
      name: "Test", slug: "test", description: "d", price: 100, categoryId: "bad",
    }))
    expect(res.status).toBe(400)
  })
})
