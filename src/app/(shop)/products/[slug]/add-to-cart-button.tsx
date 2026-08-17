"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

export function AddToCartButton({
  productId,
  disabled,
}: {
  productId: string
  disabled: boolean
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<string | null>(null)

  async function handleAddToCart() {
    setMessage(null)

    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      })

      if (res.status === 401) {
        // 未登录，跳转登录页
        router.push("/login")
        return
      }

      if (!res.ok) {
        const data = await res.json()
        setMessage(data.error || "加入购物车失败")
        return
      }

      setMessage("已加入购物车 ✓")
      startTransition(() => {
        router.refresh()
      })
    } catch {
      setMessage("网络错误，请重试")
    }
  }

  return (
    <div>
      <button
        onClick={handleAddToCart}
        disabled={disabled || isPending}
        className="w-full py-3 px-6 bg-blue-600 text-white rounded-xl font-medium text-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
      >
        {disabled ? "暂时缺货" : isPending ? "添加中..." : "加入购物车"}
      </button>
      {message && (
        <p
          className={`mt-3 text-sm text-center ${
            message.includes("✓") ? "text-green-600" : "text-red-500"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  )
}
