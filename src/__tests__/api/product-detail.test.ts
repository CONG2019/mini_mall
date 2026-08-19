import { describe, it, expect, vi, beforeEach } from "vitest"

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    product: { findUnique: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

import { GET } from "@/app/api/products/[id]/route"

function makeReq() {
  return new Request("http://localhost/api/products/1") as any
}

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) } as any
}

describe("GET /api/products/[id]", () => {
  beforeEach(() => vi.clearAllMocks())

  it("返回已上架商品详情", async () => {
    prismaMock.product.findUnique.mockResolvedValue({
      id: "1", name: "iPhone", isPublished: true, category: { name: "手机" },
    })

    const res = await GET(makeReq(), makeParams("1"))
    const json = await res.json()

    expect(json.product.name).toBe("iPhone")
  })

  it("商品不存在返回 404", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null)

    const res = await GET(makeReq(), makeParams("999"))
    expect(res.status).toBe(404)
  })

  it("未上架商品返回 404", async () => {
    prismaMock.product.findUnique.mockResolvedValue({
      id: "1", name: "iPhone", isPublished: false,
    })

    const res = await GET(makeReq(), makeParams("1"))
    expect(res.status).toBe(404)
  })
})
