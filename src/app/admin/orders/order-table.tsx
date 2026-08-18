"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState, useTransition } from "react"
import { STATUS_MAP } from "@/lib/order-utils"

interface OrderUser {
  id: string
  name: string | null
  email: string
}

interface OrderProduct {
  id: string
  name: string
  image: string
}

interface OrderItem {
  id: string
  productId: string
  quantity: number
  price: number
  product: OrderProduct
}

interface Order {
  id: string
  userId: string
  subtotal: number
  discount: number
  total: number
  status: string
  address: string
  phone: string
  paidAt: Date | null
  createdAt: Date
  user: OrderUser
  items: OrderItem[]
}

interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

interface Filters {
  search: string
  status: string
}

const VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
}

export function OrderTable({
  orders,
  pagination,
  filters,
}: {
  orders: Order[]
  pagination: Pagination
  filters: Filters
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [searchInput, setSearchInput] = useState(filters.search)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams(searchParams.toString())
    if (searchInput) {
      params.set("search", searchInput)
    } else {
      params.delete("search")
    }
    params.delete("page")
    startTransition(() => {
      router.push(`?${params.toString()}`)
    })
  }

  const handleStatusFilter = (status: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (status) {
      params.set("status", status)
    } else {
      params.delete("status")
    }
    params.delete("page")
    startTransition(() => {
      router.push(`?${params.toString()}`)
    })
  }

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const label = STATUS_MAP[newStatus]?.label || newStatus
    if (!confirm(`确定要将订单状态变更为「${label}」吗？`)) return

    setUpdatingId(orderId)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })

      if (res.ok) {
        router.refresh()
      } else {
        const data = await res.json()
        alert(data.error || "状态更新失败")
      }
    } finally {
      setUpdatingId(null)
    }
  }

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", String(page))
    startTransition(() => {
      router.push(`?${params.toString()}`)
    })
  }

  return (
    <div>
      {/* 筛选栏 */}
      <div className="bg-white rounded-lg shadow-sm border p-4 mb-6 flex items-center gap-4">
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="搜索用户名或邮箱..."
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200 transition-colors"
          >
            搜索
          </button>
        </form>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleStatusFilter("")}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              !filters.status
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            全部
          </button>
          {Object.entries(STATUS_MAP).map(([key, { label, color }]) => (
            <button
              key={key}
              onClick={() => handleStatusFilter(key)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                filters.status === key
                  ? "bg-gray-900 text-white"
                  : `${color} hover:opacity-80`
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {isPending && (
          <span className="text-sm text-gray-500">加载中...</span>
        )}
      </div>

      {/* 订单表格 */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                订单号
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                用户
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                商品
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                金额
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                状态
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                下单时间
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {orders.map((order) => {
              const allowed = VALID_TRANSITIONS[order.status] || []
              return (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="text-sm text-blue-600 hover:text-blue-800 font-mono"
                    >
                      {order.id.slice(0, 8)}...
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {order.user.name || "未设置"}
                    </div>
                    <div className="text-xs text-gray-500">{order.user.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      {order.items.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="w-8 h-8 bg-gray-100 rounded overflow-hidden flex-shrink-0"
                        >
                          {item.product.image ? (
                            <img
                              src={item.product.image}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                              无
                            </div>
                          )}
                        </div>
                      ))}
                      {order.items.length > 3 && (
                        <span className="text-xs text-gray-500 ml-1">
                          +{order.items.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      ¥{order.total.toFixed(2)}
                    </div>
                    {order.discount < 1 && (
                      <div className="text-xs text-gray-500">
                        {order.discount * 10}折
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        STATUS_MAP[order.status]?.color || "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {STATUS_MAP[order.status]?.label || order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(order.createdAt).toLocaleString("zh-CN")}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        详情
                      </Link>
                      {allowed.length > 0 && (
                        <div className="relative group">
                          <button className="text-gray-600 hover:text-gray-800 font-medium">
                            变更状态 ▾
                          </button>
                          <div className="absolute right-0 top-full mt-1 w-32 bg-white border border-gray-200 rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                            {allowed.map((s) => (
                              <button
                                key={s}
                                onClick={() => handleStatusChange(order.id, s)}
                                disabled={updatingId === order.id}
                                className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-md last:rounded-b-md disabled:opacity-50"
                              >
                                {STATUS_MAP[s]?.label || s}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
            {orders.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                  暂无订单数据
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-sm text-gray-500">
            共 {pagination.total} 个订单，第 {pagination.page}/{pagination.totalPages} 页
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => goToPage(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              上一页
            </button>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(
              (p) => (
                <button
                  key={p}
                  onClick={() => goToPage(p)}
                  className={`px-3 py-1.5 text-sm border rounded-md ${
                    p === pagination.page
                      ? "bg-blue-600 text-white border-blue-600"
                      : "border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {p}
                </button>
              )
            )}
            <button
              onClick={() => goToPage(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              下一页
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
