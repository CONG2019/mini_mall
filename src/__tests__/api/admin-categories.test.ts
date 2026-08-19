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
    category: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "admin-1", name: "Admin", email: "admin@test.com", role: "admin",
  }),
}))

import { GET, POST } from "@/app/api/admin/categories/route"

describe("GET /api/admin/categories", () => {
  beforeEach(() => vi.clearAllMocks())

  it("管理员获取分类列表", async () => {
    prismaMock.category.findMany.mockResolvedValue([
      { id: "1", name: "手机", slug: "phone", _count: { products: 3 } },
    ])

    const res = await GET()
    const json = await res.json()
    expect(json.data).toHaveLength(1)
  })
})

describe("POST /api/admin/categories", () => {
  beforeEach(() => vi.clearAllMocks())

  it("创建分类成功", async () => {
    prismaMock.category.findFirst.mockResolvedValue(null)
    prismaMock.category.create.mockResolvedValue({ id: "1", name: "新分类", slug: "new" })

    const req = new Request("http://localhost/api/admin/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "新分类", slug: "new" }),
    }) as any

    const res = await POST(req)
    const json = await res.json()
    expect(res.status).toBe(201)
    expect(json.data.name).toBe("新分类")
  })

  it("缺少字段返回 400", async () => {
    const req = new Request("http://localhost/api/admin/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "" }),
    }) as any

    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it("分类已存在返回 400", async () => {
    prismaMock.category.findFirst.mockResolvedValue({ id: "1", name: "手机" })

    const req = new Request("http://localhost/api/admin/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "手机", slug: "phone" }),
    }) as any

    const res = await POST(req)
    expect(res.status).toBe(400)
  })
})
