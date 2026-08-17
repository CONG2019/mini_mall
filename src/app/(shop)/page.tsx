import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Suspense } from "react"
import { ShopFilters } from "./shop-filters"

export const metadata = {
  title: "Mini Mall - 首页",
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const search = typeof params.search === "string" ? params.search : ""
  const category = typeof params.category === "string" ? params.category : ""
  const page = Math.max(1, parseInt(typeof params.page === "string" ? params.page : "1"))
  const pageSize = 9

  // 查询条件
  const where: Record<string, unknown> = { isPublished: true }

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { description: { contains: search } },
    ]
  }

  if (category) {
    where.category = { slug: category }
  }

  // 并行查询商品和分类
  const [products, total, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
    prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    }),
  ])

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* 搜索和分类筛选 */}
      <Suspense fallback={<div className="h-20 bg-gray-50 rounded-lg animate-pulse" />}>
        <ShopFilters
          categories={categories.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            count: c._count.products,
          }))}
          currentCategory={category}
          currentSearch={search}
        />
      </Suspense>

      {/* 商品网格 */}
      {products.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <p className="text-lg">暂无商品</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-200"
            >
              {/* 商品图片 */}
              <div className="aspect-square bg-gray-100 relative overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              {/* 商品信息 */}
              <div className="p-4">
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                  {product.category.name}
                </span>
                <h3 className="mt-2 font-medium text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                  {product.name}
                </h3>
                <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                  {product.description}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-lg font-bold text-red-600">
                    ¥{product.price.toFixed(2)}
                  </span>
                  <span className="text-xs text-gray-400">
                    库存 {product.stock}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-10">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const sp = new URLSearchParams()
            if (search) sp.set("search", search)
            if (category) sp.set("category", category)
            sp.set("page", String(p))
            return (
              <Link
                key={p}
                href={`/?${sp.toString()}`}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  p === page
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {p}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
