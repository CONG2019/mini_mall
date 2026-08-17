import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { AddToCartButton } from "./add-to-cart-button"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { name: true, description: true },
  })

  if (!product) return { title: "商品不存在" }

  return {
    title: `${product.name} - Mini Mall`,
    description: product.description,
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  const product = await prisma.product.findUnique({
    where: { slug },
    include: { category: true },
  })

  if (!product || !product.isPublished) {
    notFound()
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* 面包屑 */}
      <nav className="text-sm text-gray-500 mb-6">
        <a href="/" className="hover:text-gray-700">
          首页
        </a>
        <span className="mx-2">/</span>
        <a href={`/?category=${product.category.slug}`} className="hover:text-gray-700">
          {product.category.name}
        </a>
        <span className="mx-2">/</span>
        <span className="text-gray-900">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* 左侧大图 */}
        <div className="aspect-square bg-gray-100 rounded-2xl overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* 右侧信息 */}
        <div className="flex flex-col">
          <span className="text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full w-fit">
            {product.category.name}
          </span>

          <h1 className="mt-4 text-3xl font-bold text-gray-900">
            {product.name}
          </h1>

          <div className="mt-4 text-3xl font-bold text-red-600">
            ¥{product.price.toFixed(2)}
          </div>

          <div className="mt-6">
            <h2 className="text-sm font-medium text-gray-700 mb-2">商品描述</h2>
            <p className="text-gray-600 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          <div className="mt-6 flex items-center gap-4 text-sm text-gray-500">
            <span>
              库存：
              {product.stock > 0 ? (
                <span className="text-green-600 font-medium">
                  有货（{product.stock} 件）
                </span>
              ) : (
                <span className="text-red-500 font-medium">缺货</span>
              )}
            </span>
          </div>

          <div className="mt-8">
            <AddToCartButton
              productId={product.id}
              disabled={product.stock <= 0}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
