"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { STATUS_MAP } from "@/lib/order-utils"

const VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
}

export function OrderStatusActions({
  orderId,
  currentStatus,
}: {
  orderId: string
  currentStatus: string
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const allowed = VALID_TRANSITIONS[currentStatus] || []

  if (allowed.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        {currentStatus === "completed"
          ? "此订单已完成，无法进行更多操作"
          : "此订单已取消，无法进行更多操作"}
      </p>
    )
  }

  const handleStatusChange = async (newStatus: string) => {
    const label = STATUS_MAP[newStatus]?.label || newStatus
    if (!confirm(`确定要将订单状态变更为「${label}」吗？`)) return

    setLoading(true)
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
    } catch {
      alert("网络错误，请重试")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {allowed.map((status) => {
        const isCancel = status === "cancelled"
        return (
          <button
            key={status}
            onClick={() => handleStatusChange(status)}
            disabled={loading}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors disabled:opacity-50 ${
              isCancel
                ? "bg-red-100 text-red-700 hover:bg-red-200 border border-red-200"
                : "bg-blue-100 text-blue-700 hover:bg-blue-200 border border-blue-200"
            }`}
          >
            {loading ? "处理中..." : `变更为「${STATUS_MAP[status]?.label || status}」`}
          </button>
        )
      })}
    </div>
  )
}
