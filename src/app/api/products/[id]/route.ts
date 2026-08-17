import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET /api/products/[id] - 商品详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    })

    if (!product) {
      return NextResponse.json(
        { error: "商品不存在" },
        { status: 404 }
      )
    }

    if (!product.isPublished) {
      return NextResponse.json(
        { error: "商品未上架" },
        { status: 404 }
      )
    }

    return NextResponse.json({ product })
  } catch (error) {
    console.error("GET /api/products/[id] error:", error)
    return NextResponse.json(
      { error: "获取商品详情失败" },
      { status: 500 }
    )
  }
}