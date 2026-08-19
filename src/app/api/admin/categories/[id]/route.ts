import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "../../auth"

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    if (admin.error) return admin.error

    const { id } = await params

    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    })

    if (!category) {
      return NextResponse.json({ error: "分类不存在" }, { status: 404 })
    }

    if (category._count.products > 0) {
      return NextResponse.json(
        { error: `该分类下还有 ${category._count.products} 个商品，无法删除` },
        { status: 400 }
      )
    }

    await prisma.category.delete({ where: { id } })

    return NextResponse.json({ message: "删除成功" })
  } catch (error) {
    console.error("DELETE /api/admin/categories/[id] error:", error)
    return NextResponse.json({ error: "删除分类失败" }, { status: 500 })
  }
}
