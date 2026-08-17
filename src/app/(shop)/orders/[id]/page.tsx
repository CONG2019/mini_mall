import { getCurrentUser } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import type { Metadata } from "next"
import { OrderActions } from "./order-actions"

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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  return { title: `订单 ${id.slice(0, 8)}... - Mini Mall` }
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const { id } = await params

  const order = await prisma.order.findFirst({
    where: { id, userId: user.id },
    include: {
      items: {
        include: {
          product: { select: { name: true, image: true, slug: true } },
        },
      },
    },
  })

  if (!order) notFound()

  const status = STATUS_MAP[order.status] || {
    label: order.status,
    color: "bg-gray-100 text-gray-500",
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* 面包屑 */}
      <nav className="text-sm text-gray-500 mb-6">
        <a href="/orders" className="hover:text-gray-700">
          我的订单
        </a>
        <span className="mx-2">/</span>
        <span className="text-gray-900">订单详情</span>
      </nav>

      {/* 订单头 */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs text-gray-500">订单号</p>
            <p className="text-sm font-mono text-gray-900">{order.id}</p>
          </div>
          <span
            className={`text-sm font-medium px-3 py-1 rounded-full ${status.color}`}
          >
            {status.label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">下单时间</p>
            <p className="text-gray-900">{formatTime(order.createdAt)}</p>
          </div>
          {order.paidAt && (
            <div>
              <p className="text-gray-500">支付时间</p>
              <p className="text-gray-900">{formatTime(order.paidAt)}</p>
            </div>
          )}
          <div>
            <p className="text-gray-500">收货地址</p>
            <p className="text-gray-900">{order.address}</p>
          </div>
          <div>
            <p className="text-gray-500">联系电话</p>
            <p className="text-gray-900">{order.phone}</p>
          </div>
        </div>
      </div>

      {/* 商品明细 */}
      <div className="bg-white rounded-xl border border-gray-200 divide-y mb-4">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 p-4">
            <a
              href={`/products/${item.product.slug}`}
              className="shrink-0 w-16 h-16 bg-gray-100 rounded-lg overflow-hidden"
            >
              <img
                src={item.product.image}
                alt={item.product.name}
                className="w-full h-full object-cover"
              />
            </a>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 line-clamp-1">
                {item.product.name}
              </p>
              <p className="text-sm text-gray-500 mt-0.5">
                ¥{item.price.toFixed(2)} × {item.quantity}
              </p>
            </div>
            <p className="font-medium text-gray-900 shrink-0">
              ¥{(item.price * item.quantity).toFixed(2)}
            </p>
          </div>
        ))}
      </div>

      {/* 金额汇总 */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">商品小计</span>
            <span className="text-gray-900">¥{order.subtotal.toFixed(2)}</span>
          </div>
          {order.discount < 1 && (
            <div className="flex justify-between">
              <span className="text-gray-500">
                会员折扣（{(order.discount * 10).toFixed(1)} 折）
              </span>
              <span className="text-green-600">
                -¥{(order.subtotal - order.total).toFixed(2)}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t">
            <span className="font-medium text-gray-900">实付金额</span>
            <span className="text-xl font-bold text-red-600">
              ¥{order.total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* 操作按钮 */}
      <OrderActions orderId={order.id} status={order.status} />
    </div>
  )
}
