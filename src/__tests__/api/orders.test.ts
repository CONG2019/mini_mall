import { describe, it, expect, vi, beforeEach } from "vitest"

// ─── Mock 依赖（顺序：next/headers → prisma → auth）──────────

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: vi.fn().mockReturnValue({ value: "token" }),
    set: vi.fn(),
    delete: vi.fn(),
  }),
}))

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    cartItem: {
      findMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    order: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    product: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}))
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

const { getCurrentUserMock } = vi.hoisted(() => ({
  getCurrentUserMock: vi.fn(),
}))
vi.mock("@/lib/auth", () => ({
  getCurrentUser: getCurrentUserMock,
}))

vi.mock("@/lib/member", () => ({
  calcDiscount: vi.fn().mockReturnValue(1.0),
}))

import { POST, GET } from "@/app/api/orders/route"
import { calcDiscount } from "@/lib/member"

// ─── 辅助函数 ──────────────────────────────────────────────────

function createPostRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as any
}

const mockUser = {
  id: "user-1",
  name: "Test",
  email: "test@test.com",
  role: "user",
}

const mockCartItems = [
  {
    id: "ci-1",
    userId: "user-1",
    productId: "p-1",
    quantity: 2,
    product: { id: "p-1", name: "商品A", price: 100, stock: 10 },
  },
  {
    id: "ci-2",
    userId: "user-1",
    productId: "p-2",
    quantity: 1,
    product: { id: "p-2", name: "商品B", price: 250.5, stock: 5 },
  },
]

const mockCreatedOrder = {
  id: "order-1",
  userId: "user-1",
  subtotal: 450.5,
  discount: 1.0,
  total: 450.5,
  address: "北京市朝阳区",
  phone: "13800138000",
  status: "pending",
  items: [
    { id: "oi-1", productId: "p-1", quantity: 2, price: 100 },
    { id: "oi-2", productId: "p-2", quantity: 1, price: 250.5 },
  ],
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /api/orders
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("POST /api/orders", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getCurrentUserMock.mockResolvedValue(mockUser)
  })

  // ── 鉴权 ──────────────────────────────────────────────────

  describe("鉴权", () => {
    it("未登录用户返回 401", async () => {
      getCurrentUserMock.mockResolvedValue(null)

      const res = await POST(createPostRequest({ address: "地址", phone: "13800138000" }))
      expect(res.status).toBe(401)
      const json = await res.json()
      expect(json.error).toBe("请先登录")
    })
  })

  // ── 参数校验 ──────────────────────────────────────────────

  describe("参数校验", () => {
    it("缺少地址返回 400", async () => {
      const res = await POST(createPostRequest({ address: "", phone: "13800138000" }))
      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("请填写收货地址")
    })

    it("地址为 null 返回 400", async () => {
      const res = await POST(createPostRequest({ address: null, phone: "13800138000" }))
      expect(res.status).toBe(400)
    })

    it("地址为 undefined 返回 400", async () => {
      const res = await POST(createPostRequest({ phone: "13800138000" }))
      expect(res.status).toBe(400)
    })

    it("地址纯空格返回 400", async () => {
      const res = await POST(createPostRequest({ address: "   ", phone: "13800138000" }))
      expect(res.status).toBe(400)
    })

    it("缺少电话返回 400", async () => {
      const res = await POST(createPostRequest({ address: "地址", phone: "" }))
      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("请填写联系电话")
    })

    it("电话为 null 返回 400", async () => {
      const res = await POST(createPostRequest({ address: "地址", phone: null }))
      expect(res.status).toBe(400)
    })

    it("电话为 undefined 返回 400", async () => {
      const res = await POST(createPostRequest({ address: "地址" }))
      expect(res.status).toBe(400)
    })

    it("电话纯空格返回 400", async () => {
      const res = await POST(createPostRequest({ address: "地址", phone: "   " }))
      expect(res.status).toBe(400)
    })

    it("手机号格式错误：非1开头返回 400", async () => {
      const res = await POST(createPostRequest({ address: "地址", phone: "23800138000" }))
      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("手机号格式不正确")
    })

    it("手机号格式错误：位数不够返回 400", async () => {
      const res = await POST(createPostRequest({ address: "地址", phone: "1380013800" }))
      expect(res.status).toBe(400)
    })

    it("手机号格式错误：位数多余返回 400", async () => {
      const res = await POST(createPostRequest({ address: "地址", phone: "138001380001" }))
      expect(res.status).toBe(400)
    })

    it("手机号格式错误：包含字母返回 400", async () => {
      const res = await POST(createPostRequest({ address: "地址", phone: "1380013800a" }))
      expect(res.status).toBe(400)
    })

    it("有效手机号 13 开头通过格式校验", async () => {
      // 购物车为空时返回"购物车为空"而非"手机号格式不正确"，说明手机号通过了校验
      prismaMock.cartItem.findMany.mockResolvedValue([])
      const res = await POST(createPostRequest({ address: "地址", phone: "13800138000" }))
      const json = await res.json()
      expect(json.error).not.toBe("手机号格式不正确")
    })

    it("有效手机号 15 开头通过格式校验", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue([])
      const res = await POST(createPostRequest({ address: "地址", phone: "15800158000" }))
      const json = await res.json()
      expect(json.error).not.toBe("手机号格式不正确")
    })

    it("有效手机号 19 开头通过格式校验", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue([])
      const res = await POST(createPostRequest({ address: "地址", phone: "19800198000" }))
      const json = await res.json()
      expect(json.error).not.toBe("手机号格式不正确")
    })
  })

  // ── 购物车为空 ────────────────────────────────────────────

  describe("购物车为空", () => {
    it("购物车为空返回 400", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue([])

      const res = await POST(createPostRequest({ address: "地址", phone: "13800138000" }))
      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("购物车为空")
    })
  })

  // ── 成功创建订单 ──────────────────────────────────────────

  describe("成功创建订单", () => {
    it("正常创建订单返回 201", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue(mockCartItems)
      ;(calcDiscount as any).mockReturnValue(1.0)

      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      const res = await POST(createPostRequest({ address: "北京市朝阳区", phone: "13800138000" }))
      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json.order).toBeDefined()
      expect(json.order.id).toBe("order-1")
      expect(json.order.address).toBe("北京市朝阳区")
      expect(json.order.phone).toBe("13800138000")
    })

    it("创建订单后清空购物车", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue(mockCartItems)
      ;(calcDiscount as any).mockReturnValue(1.0)

      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      await POST(createPostRequest({ address: "地址", phone: "13800138000" }))

      // 事务内的 deleteMany 被调用
      const txFn = prismaMock.$transaction.mock.calls[0][0]
      const tx = {
        product: {
          findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
          update: vi.fn().mockResolvedValue({}),
        },
        user: {
          findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
          update: vi.fn().mockResolvedValue({}),
        },
        order: {
          create: vi.fn().mockResolvedValue(mockCreatedOrder),
        },
        cartItem: {
          deleteMany: vi.fn().mockResolvedValue({}),
        },
      }
      await txFn(tx)
      expect(tx.cartItem.deleteMany).toHaveBeenCalledWith({ where: { userId: "user-1" } })
    })

    it("小计计算正确（多件商品累加）", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue(mockCartItems)
      ;(calcDiscount as any).mockReturnValue(1.0)

      let capturedOrderData: any
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockImplementation(({ data }: any) => {
              capturedOrderData = data
              return Promise.resolve({ ...mockCreatedOrder, ...data })
            }),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      await POST(createPostRequest({ address: "地址", phone: "13800138000" }))

      // 商品A: 100 * 2 = 200, 商品B: 250.5 * 1 = 250.5, 小计 = 450.5
      expect(capturedOrderData.subtotal).toBe(450.5)
    })

    it("折扣计算正确：消费达到 8000 享 9.8 折", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue([
        { id: "ci-1", userId: "user-1", productId: "p-1", quantity: 1, product: { id: "p-1", name: "商品A", price: 100, stock: 10 } },
      ])
      ;(calcDiscount as any).mockReturnValue(0.98)

      let capturedOrderData: any
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 8000 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockImplementation(({ data }: any) => {
              capturedOrderData = data
              return Promise.resolve({ ...mockCreatedOrder, ...data })
            }),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      await POST(createPostRequest({ address: "地址", phone: "13800138000" }))

      // subtotal=100, discount=0.98, total = Math.round(100 * 0.98 * 100) / 100 = 98
      expect(capturedOrderData.discount).toBe(0.98)
      expect(capturedOrderData.total).toBe(98)
    })

    it("折扣计算正确：消费达到 80000 享 9.5 折", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue([
        { id: "ci-1", userId: "user-1", productId: "p-1", quantity: 1, product: { id: "p-1", name: "商品A", price: 200, stock: 10 } },
      ])
      ;(calcDiscount as any).mockReturnValue(0.95)

      let capturedOrderData: any
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 80000 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockImplementation(({ data }: any) => {
              capturedOrderData = data
              return Promise.resolve({ ...mockCreatedOrder, ...data })
            }),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      await POST(createPostRequest({ address: "地址", phone: "13800138000" }))

      // subtotal=200, discount=0.95, total = Math.round(200 * 0.95 * 100) / 100 = 190
      expect(capturedOrderData.discount).toBe(0.95)
      expect(capturedOrderData.total).toBe(190)
    })

    it("折扣计算正确：消费达到 800000 享 9 折", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue([
        { id: "ci-1", userId: "user-1", productId: "p-1", quantity: 1, product: { id: "p-1", name: "商品A", price: 500, stock: 10 } },
      ])
      ;(calcDiscount as any).mockReturnValue(0.9)

      let capturedOrderData: any
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 800000 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockImplementation(({ data }: any) => {
              capturedOrderData = data
              return Promise.resolve({ ...mockCreatedOrder, ...data })
            }),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      await POST(createPostRequest({ address: "地址", phone: "13800138000" }))

      // subtotal=500, discount=0.9, total = Math.round(500 * 0.9 * 100) / 100 = 450
      expect(capturedOrderData.discount).toBe(0.9)
      expect(capturedOrderData.total).toBe(450)
    })

    it("事务内扣减库存", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue(mockCartItems)
      ;(calcDiscount as any).mockReturnValue(1.0)

      let productUpdateCalls: any[] = []
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockImplementation((args: any) => {
              productUpdateCalls.push(args)
              return Promise.resolve({})
            }),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      await POST(createPostRequest({ address: "地址", phone: "13800138000" }))

      expect(productUpdateCalls).toHaveLength(2)
      expect(productUpdateCalls[0]).toEqual({
        where: { id: "p-1" },
        data: { stock: { decrement: 2 } },
      })
      expect(productUpdateCalls[1]).toEqual({
        where: { id: "p-2" },
        data: { stock: { decrement: 1 } },
      })
    })

    it("事务内更新用户消费总额和折扣", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue(mockCartItems)
      ;(calcDiscount as any).mockReturnValue(1.0)

      let userUpdateArgs: any
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 1000 }),
            update: vi.fn().mockImplementation((args: any) => {
              userUpdateArgs = args
              return Promise.resolve({})
            }),
          },
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      await POST(createPostRequest({ address: "地址", phone: "13800138000" }))

      // totalSpent 1000 + total 450.5 = 1450.5
      expect(userUpdateArgs.data.totalSpent).toBe(1450.5)
      expect(userUpdateArgs.where).toEqual({ id: "user-1" })
    })

    it("地址和电话做 trim 处理", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue(mockCartItems)
      ;(calcDiscount as any).mockReturnValue(1.0)

      let capturedOrderData: any
      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue({ stock: 10, name: "商品" }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockImplementation(({ data }: any) => {
              capturedOrderData = data
              return Promise.resolve({ ...mockCreatedOrder, ...data })
            }),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      await POST(createPostRequest({ address: "  北京市朝阳区  ", phone: " 13800138000 " }))

      expect(capturedOrderData.address).toBe("北京市朝阳区")
      expect(capturedOrderData.phone).toBe("13800138000")
    })
  })

  // ── 库存不足 ──────────────────────────────────────────────

  describe("库存不足", () => {
    it("库存不足返回 400 并包含详细信息", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue(mockCartItems)
      ;(calcDiscount as any).mockReturnValue(1.0)

      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockImplementation(({ where }: any) => {
              if (where.id === "p-1") return Promise.resolve({ stock: 1, name: "商品A" })
              return Promise.resolve({ stock: 10, name: "商品B" })
            }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      const res = await POST(createPostRequest({ address: "地址", phone: "13800138000" }))
      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("以下商品库存不足")
      expect(json.details).toBeDefined()
      expect(json.details.length).toBeGreaterThan(0)
      expect(json.details[0]).toContain("商品A")
    })

    it("商品不存在时库存视为 0", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue([
        { id: "ci-1", userId: "user-1", productId: "p-missing", quantity: 1, product: { id: "p-missing", name: "幽灵商品", price: 50, stock: 999 } },
      ])
      ;(calcDiscount as any).mockReturnValue(1.0)

      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockResolvedValue(null),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      const res = await POST(createPostRequest({ address: "地址", phone: "13800138000" }))
      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("以下商品库存不足")
      expect(json.details[0]).toContain("库存 0")
    })

    it("多件商品库存不足全部列出", async () => {
      prismaMock.cartItem.findMany.mockResolvedValue(mockCartItems)
      ;(calcDiscount as any).mockReturnValue(1.0)

      prismaMock.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: {
            findUnique: vi.fn().mockImplementation(({ where }: any) => {
              if (where.id === "p-1") return Promise.resolve({ stock: 1, name: "商品A" })
              if (where.id === "p-2") return Promise.resolve({ stock: 0, name: "商品B" })
              return Promise.resolve(null)
            }),
            update: vi.fn().mockResolvedValue({}),
          },
          user: {
            findUnique: vi.fn().mockResolvedValue({ totalSpent: 0 }),
            update: vi.fn().mockResolvedValue({}),
          },
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          cartItem: {
            deleteMany: vi.fn().mockResolvedValue({}),
          },
        }
        return fn(tx)
      })

      const res = await POST(createPostRequest({ address: "地址", phone: "13800138000" }))
      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.details).toHaveLength(2)
    })
  })

  // ── 服务器错误 ────────────────────────────────────────────

  describe("服务器错误", () => {
    it("非 StockError 异常返回 500", async () => {
      prismaMock.cartItem.findMany.mockRejectedValue(new Error("DB connection lost"))

      const res = await POST(createPostRequest({ address: "地址", phone: "13800138000" }))
      expect(res.status).toBe(500)
      const json = await res.json()
      expect(json.error).toBe("创建订单失败")
    })

    it("请求体解析失败返回 500", async () => {
      const badReq = new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "not-json",
      }) as any

      const res = await POST(badReq)
      expect(res.status).toBe(500)
      const json = await res.json()
      expect(json.error).toBe("创建订单失败")
    })
  })
})

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /api/orders
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("GET /api/orders", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getCurrentUserMock.mockResolvedValue(mockUser)
  })

  // ── 鉴权 ──────────────────────────────────────────────────

  describe("鉴权", () => {
    it("未登录用户返回 401", async () => {
      getCurrentUserMock.mockResolvedValue(null)

      const res = await GET()
      expect(res.status).toBe(401)
      const json = await res.json()
      expect(json.error).toBe("请先登录")
    })
  })

  // ── 正常路径 ──────────────────────────────────────────────

  describe("正常路径", () => {
    it("返回用户订单列表", async () => {
      const mockOrders = [
        { id: "o1", status: "pending", items: [] },
        { id: "o2", status: "shipped", items: [] },
      ]
      prismaMock.order.findMany.mockResolvedValue(mockOrders)

      const res = await GET()
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.orders).toHaveLength(2)
    })

    it("按创建时间降序排列", async () => {
      prismaMock.order.findMany.mockResolvedValue([])

      await GET()

      expect(prismaMock.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: "desc" },
        }),
      )
    })

    it("只查询当前用户的订单", async () => {
      prismaMock.order.findMany.mockResolvedValue([])

      await GET()

      expect(prismaMock.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: "user-1" },
        }),
      )
    })

    it("包含订单项和商品信息", async () => {
      prismaMock.order.findMany.mockResolvedValue([])

      await GET()

      expect(prismaMock.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            items: expect.objectContaining({
              include: expect.objectContaining({
                product: { select: { name: true, image: true } },
              }),
            }),
          }),
        }),
      )
    })

    it("无订单时返回空数组", async () => {
      prismaMock.order.findMany.mockResolvedValue([])

      const res = await GET()
      const json = await res.json()
      expect(json.orders).toEqual([])
    })

    it("返回完整订单数据结构", async () => {
      const fullOrder = {
        id: "o1",
        userId: "user-1",
        subtotal: 100,
        discount: 1.0,
        total: 100,
        address: "地址",
        phone: "13800138000",
        status: "pending",
        createdAt: new Date(),
        items: [
          {
            id: "oi-1",
            productId: "p-1",
            quantity: 1,
            price: 100,
            product: { name: "商品A", image: "/img.jpg" },
          },
        ],
      }
      prismaMock.order.findMany.mockResolvedValue([fullOrder])

      const res = await GET()
      const json = await res.json()
      expect(json.orders[0].id).toBe("o1")
      expect(json.orders[0].items).toHaveLength(1)
      expect(json.orders[0].items[0].product.name).toBe("商品A")
    })
  })

  // ── 服务器错误 ────────────────────────────────────────────

  describe("服务器错误", () => {
    it("数据库异常返回 500", async () => {
      prismaMock.order.findMany.mockRejectedValue(new Error("DB error"))

      const res = await GET()
      expect(res.status).toBe(500)
      const json = await res.json()
      expect(json.error).toBe("获取订单列表失败")
    })
  })
})
