import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"

export const metadata = {
  title: "我的订单 - Mini Mall",
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: "待付款", color: "bg-yellow-100 text-yellow-800" },
  paid: { label: "已支付", color: "bg-blue-100 text-blue-800" },
  shipped: { label: "已发货", color: "bg-purple-100 text-purple-800" },
  completed: { label: "已完成", color: "bg-green-100 text-green-800" },
  cancelled: { label: "已取消", color: "bg-gray-100 text-gray-500" },
}

function formatTime(date: Date) {
  return new Date(date).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default async function OrdersPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: {
      items: {
        include: {
          product: { select: { name: true, image: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">我的订单</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-500 text-lg mb-4">暂无订单</p>
          <Link
            href="/"
            className="inline-block px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            去购物
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const status = STATUS_MAP[order.status] || {
              label: order.status,
              color: "bg-gray-100 text-gray-500",
            }

            return (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block bg-white rounded-xl border border-gray-200 p-4 sm:p-6 hover:shadow-md transition-shadow"
              >
                {/* 头部：订单号 + 状态 */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-gray-500">
                    订单号：{order.id.slice(0, 12)}...
                  </span>
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${status.color}`}
                  >
                    {status.label}
                  </span>
                </div>

                {/* 商品缩略 */}
                <div className="flex items-center gap-3 mb-3">
                  {order.items.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="w-14 h-14 bg-gray-100 rounded-lg overflow-hidden shrink-0"
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                  {order.items.length > 3 && (
                    <span className="text-xs text-gray-400">
                      +{order.items.length - 3} 件
                    </span>
                  )}
                </div>

                {/* 底部：时间 + 金额 */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">
                    {formatTime(order.createdAt)}
                  </span>
                  <span className="font-medium text-gray-900">
                    合计：
                    <span className="text-red-600 text-lg">
                      ¥{order.total.toFixed(2)}
                    </span>
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
