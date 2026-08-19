import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "../auth"

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"))
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get("pageSize") || "20")))
    const search = searchParams.get("search") || ""
    const categoryId = searchParams.get("categoryId") || ""

    const where: Record<string, unknown> = {}
    if (search) {
      where.name = { contains: search }
    }
    if (categoryId) {
      where.categoryId = categoryId
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.product.count({ where }),
    ])

    return NextResponse.json({
      data: products,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    })
  } catch (error) {
    console.error("GET /api/admin/products error:", error)
    return NextResponse.json({ error: "获取商品列表失败" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const body = await request.json()
    const { name, slug, description, price, image, categoryId, stock, isPublished } = body

    // 验证必填字段
    if (!name || !slug || !description || price === undefined || !categoryId) {
      return NextResponse.json({ error: "请填写所有必填字段" }, { status: 400 })
    }

    if (typeof price !== "number" || price < 0) {
      return NextResponse.json({ error: "价格必须为非负数" }, { status: 400 })
    }

    if (stock !== undefined && (typeof stock !== "number" || stock < 0 || !Number.isInteger(stock))) {
      return NextResponse.json({ error: "库存必须为非负整数" }, { status: 400 })
    }

    // 检查 slug 唯一性
    const existing = await prisma.product.findUnique({ where: { slug } })
    if (existing) {
      return NextResponse.json({ error: "商品标识已存在" }, { status: 400 })
    }

    // 检查分类存在
    const category = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!category) {
      return NextResponse.json({ error: "分类不存在" }, { status: 400 })
    }

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description,
        price,
        image: image || "/placeholder.svg",
        categoryId,
        stock: stock ?? 0,
        isPublished: isPublished ?? false,
      },
      include: { category: true },
    })

    return NextResponse.json({ data: product }, { status: 201 })
  } catch (error) {
    console.error("POST /api/admin/products error:", error)
    return NextResponse.json({ error: "创建商品失败" }, { status: 500 })
  }
}
