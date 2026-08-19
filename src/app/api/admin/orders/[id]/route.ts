import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { VALID_TRANSITIONS } from "@/lib/order-utils"
import { requireAdmin } from "../../auth"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { id } = await params
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: {
          include: { product: { select: { id: true, name: true, image: true } } },
        },
      },
    })

    if (!order) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 })
    }

    return NextResponse.json({ data: order })
  } catch (error) {
    console.error("GET /api/admin/orders/[id] error:", error)
    return NextResponse.json({ error: "获取订单详情失败" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { id } = await params
    const { status } = await request.json()

    const order = await prisma.order.findUnique({ where: { id } })
    if (!order) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 })
    }

    // 状态机校验
    const allowed = VALID_TRANSITIONS[order.status] || []
    if (!allowed.includes(status)) {
      return NextResponse.json(
        { error: `订单状态 ${order.status} 不能变更为 ${status}` },
        { status: 400 }
      )
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: {
          include: { product: { select: { id: true, name: true, image: true } } },
        },
      },
    })

    return NextResponse.json({ data: updated })
  } catch (error) {
    console.error("PATCH /api/admin/orders/[id] error:", error)
    return NextResponse.json({ error: "更新订单状态失败" }, { status: 500 })
  }
}
