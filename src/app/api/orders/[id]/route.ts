import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/auth"

// 会员折扣计算
function calcDiscount(totalSpent: number): number {
  if (totalSpent >= 800000) return 0.9
  if (totalSpent >= 80000) return 0.95
  if (totalSpent >= 8000) return 0.98
  return 1.0
}

// GET /api/orders/[id] - 订单详情
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 })
    }

    const { id } = await params

    const order = await prisma.order.findFirst({
      where: { id, userId: user.id },
      include: {
        items: {
          include: {
            product: { select: { name: true, image: true, slug: true } },
          },
        },
      },
    })

    if (!order) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 })
    }

    return NextResponse.json({ order })
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error)
    return NextResponse.json({ error: "获取订单详情失败" }, { status: 500 })
  }
}

// PUT /api/orders/[id] - 模拟支付（PENDING -> PAID）
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 })
    }

    const { id } = await params
    const { action } = await request.json()

    const order = await prisma.order.findFirst({
      where: { id, userId: user.id },
      include: { items: true },
    })

    if (!order) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 })
    }

    // 状态流转校验
    const validTransitions: Record<string, string[]> = {
      pending: ["paid", "cancelled"],
      paid: ["shipped", "cancelled"],
      shipped: ["completed", "cancelled"],
      completed: [],
      cancelled: [],
    }

    const allowed = validTransitions[order.status] || []
    if (!allowed.includes(action)) {
      return NextResponse.json(
        { error: `不能从"${getStatusLabel(order.status)}"变更为"${getStatusLabel(action)}"` },
        { status: 400 },
      )
    }

    // 事务：更新状态 + 恢复库存（取消时）
    const updated = await prisma.$transaction(async (tx) => {
      // 1. 更新订单状态
      const updateData: Record<string, unknown> = { status: action }
      if (action === "paid") {
        updateData.paidAt = new Date()
      }

      const updatedOrder = await tx.order.update({
        where: { id },
        data: updateData,
        include: {
          items: {
            include: {
              product: { select: { name: true, image: true, slug: true } },
            },
          },
        },
      })

      // 2. 取消订单时恢复库存 + 扣减消费总额
      if (action === "cancelled") {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          })
        }

        // 扣减消费总额 + 重算折扣
        const currentUser = await tx.user.findUnique({
          where: { id: user.id },
          select: { totalSpent: true },
        })
        const newTotalSpent = Math.max(
          0,
          (currentUser?.totalSpent ?? 0) - order.total,
        )
        const newDiscount = calcDiscount(newTotalSpent)
        await tx.user.update({
          where: { id: user.id },
          data: { totalSpent: newTotalSpent, discount: newDiscount },
        })
      }

      return updatedOrder
    })

    return NextResponse.json({ order: updated })
  } catch (error) {
    console.error("PUT /api/orders/[id] error:", error)
    return NextResponse.json({ error: "操作失败" }, { status: 500 })
  }
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: "待付款",
    paid: "已支付",
    shipped: "已发货",
    completed: "已完成",
    cancelled: "已取消",
  }
  return labels[status] || status
}
