import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/app/api/admin/auth"
import { OrderTable } from "./order-table"

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; search?: string }>
}) {
  const admin = await requireAdmin()
  if (admin.error) return null

  const params = await searchParams
  const page = Math.max(1, parseInt(params.page || "1"))
  const pageSize = 20
  const status = params.status || ""
  const search = params.search || ""

  const where: Record<string, unknown> = {}
  if (status) {
    where.status = status
  }
  if (search) {
    where.user = {
      OR: [
        { name: { contains: search } },
        { email: { contains: search } },
      ],
    }
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: {
          include: { product: { select: { id: true, name: true, image: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.order.count({ where }),
  ])

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900">订单管理</h1>
        <span className="text-sm text-gray-500">共 {total} 个订单</span>
      </div>

      <OrderTable
        orders={orders}
        pagination={{ page, pageSize, total, totalPages }}
        filters={{ search, status }}
      />
    </div>
  )
}
