import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/app/api/admin/auth"
import { notFound, redirect } from "next/navigation"
import { OrderStatusActions } from "./order-status-actions"
import { STATUS_MAP } from "@/lib/order-utils"

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const admin = await requireAdmin()
  if (admin.error) redirect("/login")

  const { id } = await params
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      items: {
        include: { product: { select: { id: true, name: true, image: true, slug: true } } },
      },
    },
  })

  if (!order) notFound()

  const statusInfo = STATUS_MAP[order.status] || {
    label: order.status,
    color: "bg-gray-100 text-gray-800",
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">订单详情</h1>
          <p className="text-sm text-gray-500 mt-1 font-mono">{order.id}</p>
        </div>
        <a
          href="/admin/orders"
          className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200 transition-colors"
        >
          返回列表
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 订单信息 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 状态与操作 */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">订单状态</h2>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color}`}
              >
                {statusInfo.label}
              </span>
            </div>
            <OrderStatusActions orderId={order.id} currentStatus={order.status} />
          </div>

          {/* 商品列表 */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">商品明细</h2>
            <div className="space-y-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg"
                >
                  <div className="w-16 h-16 bg-white rounded-md overflow-hidden flex-shrink-0 border">
                    {item.product.image ? (
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                        无图
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      单价 ¥{item.price.toFixed(2)} × {item.quantity}
                    </p>
                  </div>
                  <div className="text-sm font-medium text-gray-900">
                    ¥{(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 收货信息 */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">收货信息</h2>
            <div className="space-y-2 text-sm">
              <div className="flex">
                <span className="w-20 text-gray-500">收货人：</span>
                <span className="text-gray-900">{order.user.name || "未设置"}</span>
              </div>
              <div className="flex">
                <span className="w-20 text-gray-500">联系电话：</span>
                <span className="text-gray-900">{order.phone}</span>
              </div>
              <div className="flex">
                <span className="w-20 text-gray-500">收货地址：</span>
                <span className="text-gray-900">{order.address}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 侧边信息 */}
        <div className="space-y-6">
          {/* 金额汇总 */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">金额信息</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">商品总价</span>
                <span className="text-gray-900">¥{order.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">会员折扣</span>
                <span className="text-gray-900">
                  {order.discount < 1 ? `${order.discount * 10}折` : "无折扣"}
                </span>
              </div>
              <div className="border-t pt-3 flex justify-between">
                <span className="font-medium text-gray-900">实付金额</span>
                <span className="text-lg font-bold text-red-600">
                  ¥{order.total.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* 用户信息 */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">用户信息</h2>
            <div className="space-y-2 text-sm">
              <div className="flex">
                <span className="w-16 text-gray-500">用户名：</span>
                <span className="text-gray-900">{order.user.name || "未设置"}</span>
              </div>
              <div className="flex">
                <span className="w-16 text-gray-500">邮箱：</span>
                <span className="text-gray-900">{order.user.email}</span>
              </div>
            </div>
          </div>

          {/* 时间信息 */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">时间信息</h2>
            <div className="space-y-2 text-sm">
              <div className="flex">
                <span className="w-16 text-gray-500">下单时间：</span>
                <span className="text-gray-900">
                  {new Date(order.createdAt).toLocaleString("zh-CN")}
                </span>
              </div>
              {order.paidAt && (
                <div className="flex">
                  <span className="w-16 text-gray-500">支付时间：</span>
                  <span className="text-gray-900">
                    {new Date(order.paidAt).toLocaleString("zh-CN")}
                  </span>
                </div>
              )}
              <div className="flex">
                <span className="w-16 text-gray-500">更新时间：</span>
                <span className="text-gray-900">
                  {new Date(order.updatedAt).toLocaleString("zh-CN")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
