import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "../auth"

export async function GET() {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const categories = await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    })

    return NextResponse.json({ data: categories })
  } catch (error) {
    console.error("GET /api/admin/categories error:", error)
    return NextResponse.json({ error: "获取分类列表失败" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const body = await request.json()
    const { name, slug } = body

    if (!name || !slug) {
      return NextResponse.json({ error: "分类名称和标识不能为空" }, { status: 400 })
    }

    const existing = await prisma.category.findFirst({
      where: { OR: [{ name }, { slug }] },
    })
    if (existing) {
      return NextResponse.json({ error: "分类名称或标识已存在" }, { status: 400 })
    }

    const category = await prisma.category.create({
      data: { name, slug },
    })

    return NextResponse.json({ data: category }, { status: 201 })
  } catch (error) {
    console.error("POST /api/admin/categories error:", error)
    return NextResponse.json({ error: "创建分类失败" }, { status: 500 })
  }
}
