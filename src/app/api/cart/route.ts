import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/auth"

// POST /api/cart - 添加商品到购物车
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 })
    }

    const { productId, quantity = 1 } = await request.json()

    if (!productId || typeof quantity !== "number" || quantity < 1) {
      return NextResponse.json({ error: "参数无效" }, { status: 400 })
    }

    // 检查商品是否存在且已上架
    const product = await prisma.product.findUnique({
      where: { id: productId },
    })

    if (!product || !product.isPublished) {
      return NextResponse.json({ error: "商品不存在或已下架" }, { status: 404 })
    }

    if (product.stock < quantity) {
      return NextResponse.json({ error: "库存不足" }, { status: 400 })
    }

    // 更新或创建购物车项
    const cartItem = await prisma.cartItem.upsert({
      where: {
        userId_productId: {
          userId: user.id,
          productId,
        },
      },
      update: {
        quantity: { increment: quantity },
      },
      create: {
        userId: user.id,
        productId,
        quantity,
      },
    })

    return NextResponse.json({ cartItem })
  } catch (error) {
    console.error("POST /api/cart error:", error)
    return NextResponse.json({ error: "加入购物车失败" }, { status: 500 })
  }
}

// GET /api/cart - 获取当前用户购物车
export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 })
    }

    const cartItems = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: { category: true },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ cartItems })
  } catch (error) {
    console.error("GET /api/cart error:", error)
    return NextResponse.json({ error: "获取购物车失败" }, { status: 500 })
  }
}
