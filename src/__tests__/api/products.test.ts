import { describe, it, expect, vi, beforeEach } from "vitest"

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    product: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

import { GET } from "@/app/api/products/route"

function makeReq(url: string) {
  return new Request(url) as any
}

describe("GET /api/products", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回商品列表和分页信息", async () => {
    prismaMock.product.findMany.mockResolvedValue([
      { id: "1", name: "iPhone", price: 999, category: { name: "手机" } },
    ])
    prismaMock.product.count.mockResolvedValue(1)

    const res = await GET(makeReq("http://localhost/api/products"))
    const json = await res.json()

    expect(json.products).toHaveLength(1)
    expect(json.pagination.total).toBe(1)
    expect(json.pagination.page).toBe(1)
  })

  it("搜索参数传递给 prisma", async () => {
    prismaMock.product.findMany.mockResolvedValue([])
    prismaMock.product.count.mockResolvedValue(0)

    await GET(makeReq("http://localhost/api/products?search=phone&category=electronics&page=2"))

    const callArgs = prismaMock.product.findMany.mock.calls[0][0]
    expect(callArgs.where.OR).toBeDefined()
    expect(callArgs.where.category).toEqual({ slug: "electronics" })
    expect(callArgs.skip).toBe(9)
  })

  it("page 参数小于 1 时修正为 1", async () => {
    prismaMock.product.findMany.mockResolvedValue([])
    prismaMock.product.count.mockResolvedValue(0)

    const res = await GET(makeReq("http://localhost/api/products?page=0"))
    const json = await res.json()

    expect(json.pagination.page).toBe(1)
  })
})
