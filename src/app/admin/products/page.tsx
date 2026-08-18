import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/app/api/admin/auth"
import { ProductTable } from "./product-table"

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; categoryId?: string }>
}) {
  const admin = await requireAdmin()
  if (admin.error) return null

  const params = await searchParams
  const page = Math.max(1, parseInt(params.page || "1"))
  const pageSize = 20
  const search = params.search || ""
  const categoryId = params.categoryId || ""

  const where: Record<string, unknown> = {}
  if (search) {
    where.name = { contains: search }
  }
  if (categoryId) {
    where.categoryId = categoryId
  }

  const [products, total, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ])

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900">商品管理</h1>
        <a
          href="/admin/products/new"
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
        >
          新增商品
        </a>
      </div>

      <ProductTable
        products={products}
        categories={categories}
        pagination={{ page, pageSize, total, totalPages }}
        filters={{ search, categoryId }}
      />
    </div>
  )
}
