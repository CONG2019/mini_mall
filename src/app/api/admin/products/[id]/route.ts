import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "../../auth"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { id } = await params
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    })

    if (!product) {
      return NextResponse.json({ error: "商品不存在" }, { status: 404 })
    }

    return NextResponse.json({ data: product })
  } catch (error) {
    console.error("GET /api/admin/products/[id] error:", error)
    return NextResponse.json({ error: "获取商品详情失败" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { id } = await params
    const body = await request.json()
    const { name, slug, description, price, image, categoryId, stock, isPublished } = body

    const existing = await prisma.product.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "商品不存在" }, { status: 404 })
    }

    // 验证
    if (!name || !slug || !description || price === undefined || !categoryId) {
      return NextResponse.json({ error: "请填写所有必填字段" }, { status: 400 })
    }

    if (typeof price !== "number" || price < 0) {
      return NextResponse.json({ error: "价格必须为非负数" }, { status: 400 })
    }

    if (stock !== undefined && (typeof stock !== "number" || stock < 0 || !Number.isInteger(stock))) {
      return NextResponse.json({ error: "库存必须为非负整数" }, { status: 400 })
    }

    // slug 唯一性（排除自身）
    if (slug !== existing.slug) {
      const slugTaken = await prisma.product.findUnique({ where: { slug } })
      if (slugTaken) {
        return NextResponse.json({ error: "商品标识已存在" }, { status: 400 })
      }
    }

    // 检查分类存在
    const category = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!category) {
      return NextResponse.json({ error: "分类不存在" }, { status: 400 })
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        name,
        slug,
        description,
        price,
        image: image || existing.image,
        categoryId,
        stock: stock ?? existing.stock,
        isPublished: isPublished ?? existing.isPublished,
      },
      include: { category: true },
    })

    return NextResponse.json({ data: product })
  } catch (error) {
    console.error("PUT /api/admin/products/[id] error:", error)
    return NextResponse.json({ error: "更新商品失败" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { id } = await params
    const product = await prisma.product.findUnique({ where: { id } })

    if (!product) {
      return NextResponse.json({ error: "商品不存在" }, { status: 404 })
    }

    // 检查是否有订单引用
    const orderItemCount = await prisma.orderItem.count({ where: { productId: id } })
    if (orderItemCount > 0) {
      return NextResponse.json(
        { error: `该商品已被 ${orderItemCount} 个订单引用，无法删除` },
        { status: 400 }
      )
    }

    // 先删购物车项
    await prisma.cartItem.deleteMany({ where: { productId: id } })
    await prisma.product.delete({ where: { id } })

    return NextResponse.json({ message: "删除成功" })
  } catch (error) {
    console.error("DELETE /api/admin/products/[id] error:", error)
    return NextResponse.json({ error: "删除商品失败" }, { status: 500 })
  }
}
