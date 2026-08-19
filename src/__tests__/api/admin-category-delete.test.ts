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
    category: { findUnique: vi.fn(), delete: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn().mockResolvedValue({
    id: "admin-1", name: "Admin", email: "admin@test.com", role: "admin",
  }),
}))

import { DELETE } from "@/app/api/admin/categories/[id]/route"

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) } as any
}

describe("DELETE /api/admin/categories/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("删除分类成功", async () => {
    prismaMock.category.findUnique.mockResolvedValue({
      id: "1", name: "手机", _count: { products: 0 },
    })
    prismaMock.category.delete.mockResolvedValue(undefined)

    const req = new Request("http://localhost/api/admin/categories/1", { method: "DELETE" }) as any
    const res = await DELETE(req, makeParams("1"))
    const json = await res.json()
    expect(json.message).toBe("删除成功")
  })

  it("分类不存在返回 404", async () => {
    prismaMock.category.findUnique.mockResolvedValue(null)

    const req = new Request("http://localhost/api/admin/categories/999", { method: "DELETE" }) as any
    const res = await DELETE(req, makeParams("999"))
    expect(res.status).toBe(404)
  })

  it("分类下有商品返回 400", async () => {
    prismaMock.category.findUnique.mockResolvedValue({
      id: "1", name: "手机", _count: { products: 3 },
    })

    const req = new Request("http://localhost/api/admin/categories/1", { method: "DELETE" }) as any
    const res = await DELETE(req, makeParams("1"))
    expect(res.status).toBe(400)
  })
})
