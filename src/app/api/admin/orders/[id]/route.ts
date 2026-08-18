import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "../../auth"
import { calcDiscount } from "@/lib/member"

const validTransitions: Record<string, string[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin()
  if (admin.error) return admin.error

  const { id } = await params
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      items: {
        include: { product: { select: { id: true, name: true, image: true, slug: true } } },
      },
    },
  })

  if (!order) {
    return NextResponse.json({ error: "订单不存在" }, { status: 404 })
  }

  return NextResponse.json({ data: order })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin()
  if (admin.error) return admin.error

  const { id } = await params
  const body = await request.json()
  const { status } = body

  if (!status) {
    return NextResponse.json({ error: "请提供订单状态" }, { status: 400 })
  }

  const order = await prisma.order.findUnique({ where: { id } })
  if (!order) {
    return NextResponse.json({ error: "订单不存在" }, { status: 404 })
  }

  const allowed = validTransitions[order.status] || []
  if (!allowed.includes(status)) {
    return NextResponse.json(
      { error: `订单状态不能从 "${order.status}" 变更为 "${status}"` },
      { status: 400 }
    )
  }

  const updateData: Record<string, unknown> = { status }

  // 取消订单时恢复库存
  if (status === "cancelled") {
    await prisma.$transaction(async (tx) => {
      // 恢复库存
      const orderItems = await tx.orderItem.findMany({ where: { orderId: id } })
      for (const item of orderItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        })
      }

      // 恢复用户累计消费
      const user = await tx.user.findUnique({ where: { id: order.userId } })
      const newTotalSpent = Math.max(0, (user?.totalSpent || 0) - order.total)
      await tx.user.update({
        where: { id: order.userId },
        data: {
          totalSpent: { decrement: order.total },
          discount: calcDiscount(newTotalSpent),
        },
      })

      await tx.order.update({ where: { id }, data: updateData })
    })
  } else if (status === "paid") {
    updateData.paidAt = new Date()
    await prisma.order.update({ where: { id }, data: updateData })
  } else {
    await prisma.order.update({ where: { id }, data: updateData })
  }

  const updated = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      items: { include: { product: { select: { name: true } } } },
    },
  })

  return NextResponse.json({ data: updated })
}

