import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/auth"

// 会员折扣计算：累计消费门槛
function calcDiscount(totalSpent: number): number {
  if (totalSpent >= 800000) return 0.9
  if (totalSpent >= 80000) return 0.95
  if (totalSpent >= 8000) return 0.98
  return 1.0
}

// POST /api/orders - 从购物车创建订单
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 })
    }

    const { address, phone } = await request.json()

    if (!address?.trim()) {
      return NextResponse.json({ error: "请填写收货地址" }, { status: 400 })
    }
    if (!phone?.trim()) {
      return NextResponse.json({ error: "请填写联系电话" }, { status: 400 })
    }
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
      return NextResponse.json({ error: "手机号格式不正确" }, { status: 400 })
    }

    // 获取购物车商品
    const cartItems = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { product: true },
    })

    if (cartItems.length === 0) {
      return NextResponse.json({ error: "购物车为空" }, { status: 400 })
    }

    // 计算小计
    const subtotal = cartItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    )

    // 事务：库存校验 + 创建订单 + 扣减库存 + 更新会员 + 清空购物车
    const order = await prisma.$transaction(async (tx) => {
      // 1. 在事务内重新读取库存并校验（防 TOCTOU 竞态）
      const outOfStock: string[] = []
      for (const item of cartItems) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { stock: true, name: true },
        })
        if (!product || product.stock < item.quantity) {
          outOfStock.push(
            `${item.product.name}（库存 ${product?.stock ?? 0}，需 ${item.quantity}）`,
          )
        }
      }
      if (outOfStock.length > 0) {
        throw new StockError(outOfStock)
      }

      // 2. 重新计算会员折扣（基于事务开始时的 totalSpent）
      const currentUser = await tx.user.findUnique({
        where: { id: user.id },
        select: { totalSpent: true },
      })
      const discount = calcDiscount(currentUser?.totalSpent ?? 0)
      const total = Math.round(subtotal * discount * 100) / 100

      // 3. 创建订单
      const newOrder = await tx.order.create({
        data: {
          userId: user.id,
          subtotal,
          discount,
          total,
          address: address.trim(),
          phone: phone.trim(),
          items: {
            create: cartItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.product.price,
            })),
          },
        },
        include: { items: true },
      })

      // 4. 扣减库存
      for (const item of cartItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        })
      }

      // 5. 累加消费总额 + 重算折扣
      const newTotalSpent = (currentUser?.totalSpent ?? 0) + total
      const newDiscount = calcDiscount(newTotalSpent)
      await tx.user.update({
        where: { id: user.id },
        data: { totalSpent: newTotalSpent, discount: newDiscount },
      })

      // 6. 清空购物车
      await tx.cartItem.deleteMany({ where: { userId: user.id } })

      return newOrder
    })

    return NextResponse.json({ order }, { status: 201 })
  } catch (error) {
    if (error instanceof StockError) {
      return NextResponse.json(
        { error: "以下商品库存不足", details: error.details },
        { status: 400 },
      )
    }
    console.error("POST /api/orders error:", error)
    return NextResponse.json({ error: "创建订单失败" }, { status: 500 })
  }
}

// 自定义错误：库存不足
class StockError extends Error {
  constructor(public details: string[]) {
    super("库存不足")
  }
}

// GET /api/orders - 我的订单列表
export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 })
    }

    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      include: {
        items: {
          include: { product: { select: { name: true, image: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ orders })
  } catch (error) {
    console.error("GET /api/orders error:", error)
    return NextResponse.json({ error: "获取订单列表失败" }, { status: 500 })
  }
}
