import Link from "next/link"
import { prisma } from "@/lib/prisma"

export default async function AdminDashboard() {
  const [productCount, orderCount, categoryCount, userCount, pendingOrderCount] =
    await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
      prisma.category.count(),
      prisma.user.count(),
      prisma.order.count({ where: { status: "pending" } }),
    ])

  const stats = [
    {
      label: "商品总数",
      value: productCount,
      href: "/admin/products",
      color: "bg-blue-500",
    },
    {
      label: "订单总数",
      value: orderCount,
      href: "/admin/orders",
      color: "bg-green-500",
    },
    {
      label: "待处理订单",
      value: pendingOrderCount,
      href: "/admin/orders?status=pending",
      color: "bg-amber-500",
    },
    {
      label: "分类数量",
      value: categoryCount,
      href: "/admin/categories",
      color: "bg-purple-500",
    },
    {
      label: "注册用户",
      value: userCount,
      href: "/admin",
      color: "bg-pink-500",
    },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">管理后台</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                <span className="text-white text-xl font-bold">
                  {stat.value}
                </span>
              </div>
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
