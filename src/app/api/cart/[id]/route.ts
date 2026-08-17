import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/auth"

// PUT /api/cart/[id] - 修改购物车商品数量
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
    const { quantity } = await request.json()

    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json({ error: "数量必须为正整数" }, { status: 400 })
    }

    // 查找购物车项，确保属于当前用户
    const cartItem = await prisma.cartItem.findFirst({
      where: { id, userId: user.id },
      include: { product: true },
    })

    if (!cartItem) {
      return NextResponse.json({ error: "购物车项不存在" }, { status: 404 })
    }

    // 检查库存
    if (cartItem.product.stock < quantity) {
      return NextResponse.json({ error: "库存不足" }, { status: 400 })
    }

    const updated = await prisma.cartItem.update({
      where: { id },
      data: { quantity },
    })

    return NextResponse.json({ cartItem: updated })
  } catch (error) {
    console.error("PUT /api/cart/[id] error:", error)
    return NextResponse.json({ error: "修改数量失败" }, { status: 500 })
  }
}

// DELETE /api/cart/[id] - 删除购物车项
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 })
    }

    const { id } = await params

    // 确保属于当前用户
    const cartItem = await prisma.cartItem.findFirst({
      where: { id, userId: user.id },
    })

    if (!cartItem) {
      return NextResponse.json({ error: "购物车项不存在" }, { status: 404 })
    }

    await prisma.cartItem.delete({ where: { id } })

    return NextResponse.json({ message: "已删除" })
  } catch (error) {
    console.error("DELETE /api/cart/[id] error:", error)
    return NextResponse.json({ error: "删除失败" }, { status: 500 })
  }
}
