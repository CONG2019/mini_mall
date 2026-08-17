"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

interface OrderActionsProps {
  orderId: string
  status: string
}

export function OrderActions({ orderId, status }: OrderActionsProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  async function handleAction(action: string) {
    setLoading(true)
    setMessage(null)

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })

      const data = await res.json()

      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "操作失败" })
        return
      }

      setMessage({ type: "success", text: "操作成功" })
      router.refresh()
    } catch {
      setMessage({ type: "error", text: "网络错误，请重试" })
    } finally {
      setLoading(false)
    }
  }

  // 根据状态显示不同按钮
  const buttons: { label: string; action: string; style: string }[] = []

  if (status === "pending") {
    buttons.push({
      label: "立即支付",
      action: "paid",
      style: "bg-blue-600 text-white hover:bg-blue-700",
    })
    buttons.push({
      label: "取消订单",
      action: "cancelled",
      style: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50",
    })
  } else if (status === "paid") {
    buttons.push({
      label: "取消订单",
      action: "cancelled",
      style: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50",
    })
  } else if (status === "shipped") {
    buttons.push({
      label: "确认收货",
      action: "completed",
      style: "bg-green-600 text-white hover:bg-green-700",
    })
  }

  if (buttons.length === 0) return null

  return (
    <div>
      {message && (
        <div
          className={`mb-4 px-4 py-2 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-600"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex gap-3">
        {buttons.map((btn) => (
          <button
            key={btn.action}
            onClick={() => handleAction(btn.action)}
            disabled={loading}
            className={`flex-1 py-3 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${btn.style}`}
          >
            {loading ? "处理中..." : btn.label}
          </button>
        ))}
      </div>
    </div>
  )
}
