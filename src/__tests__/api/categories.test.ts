import { describe, it, expect, vi, beforeEach } from "vitest"

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    category: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

import { GET } from "@/app/api/categories/route"

describe("GET /api/categories", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回分类列表", async () => {
    prismaMock.category.findMany.mockResolvedValue([
      { id: "1", name: "手机", slug: "phone", _count: { products: 3 } },
    ])

    const res = await GET()
    const json = await res.json()

    expect(json.categories).toHaveLength(1)
    expect(json.categories[0].name).toBe("手机")
  })

  it("空列表返回空数组", async () => {
    prismaMock.category.findMany.mockResolvedValue([])

    const res = await GET()
    const json = await res.json()

    expect(json.categories).toHaveLength(0)
  })
})
