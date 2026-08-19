"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"

interface CartItemProduct {
  id: string
  name: string
  slug: string
  price: number
  image: string
  stock: number
  category: { name: string }
}

interface CartItem {
  id: string
  quantity: number
  product: CartItemProduct
}

export function CartContent() {
  const router = useRouter()
  const [items, setItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [showCheckout, setShowCheckout] = useState(false)
  const [address, setAddress] = useState("")
  const [phone, setPhone] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [checkoutError, setCheckoutError] = useState("")
  const [fetchError, setFetchError] = useState("")

  async function handleCheckout() {
    setCheckoutError("")

    if (!address.trim()) {
      setCheckoutError("请填写收货地址")
      return
    }
    if (!phone.trim()) {
      setCheckoutError("请填写联系电话")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: address.trim(), phone: phone.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.details) {
          setCheckoutError(`${data.error}：${data.details.join("、")}`)
        } else {
          setCheckoutError(data.error || "下单失败")
        }
        return
      }

      // 下单成功，跳转到订单详情
      router.push(`/orders/${data.order.id}`)
    } catch {
      setCheckoutError("网络错误，请重试")
    } finally {
      setSubmitting(false)
    }
  }

  const fetchCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart")
      if (res.status === 401) {
        router.push("/login")
        return
      }
      const data = await res.json()
      setItems(data.cartItems || [])
    } catch {
      setFetchError("加载购物车失败，请刷新页面重试")
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    fetchCart()
  }, [fetchCart])

  async function updateQuantity(cartItemId: string, newQty: number) {
    if (newQty < 1) return
    setUpdating(cartItemId)

    try {
      const res = await fetch(`/api/cart/${cartItemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: newQty }),
      })

      if (!res.ok) {
        const data = await res.json()
        toast.error(data.error || "修改失败")
        return
      }

      setItems((prev) =>
        prev.map((item) =>
          item.id === cartItemId ? { ...item, quantity: newQty } : item,
        ),
      )
    } catch {
      toast.error("网络错误，请重试")
    } finally {
      setUpdating(null)
    }
  }

  async function removeItem(cartItemId: string) {
    setUpdating(cartItemId)

    try {
      const res = await fetch(`/api/cart/${cartItemId}`, {
        method: "DELETE",
      })

      if (!res.ok) {
        toast.error("删除失败")
        return
      }

      setItems((prev) => prev.filter((item) => item.id !== cartItemId))
    } catch {
      toast.error("网络错误，请重试")
    } finally {
      setUpdating(null)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-20 text-gray-500">加载中...</div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-20">
        {fetchError ? (
          <div className="space-y-4">
            <p className="text-red-500 text-lg">{fetchError}</p>
            <button
              onClick={() => {
                setFetchError("")
                setLoading(true)
                fetchCart()
              }}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              重试
            </button>
          </div>
        ) : (
          <>
            <p className="text-gray-500 text-lg mb-4">购物车是空的</p>
            <Link
              href="/"
              className="inline-block px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              去逛逛
            </Link>
          </>
        )}
        <Link
          href="/"
          className="inline-block px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          去逛逛
        </Link>
      </div>
    )
  }

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  )

  return (
    <div className="space-y-4">
      {/* 商品列表 */}
      <div className="bg-white rounded-xl border border-gray-200 divide-y">
        {items.map((item) => {
          const subtotal = item.product.price * item.quantity
          const isUpdating = updating === item.id

          return (
            <div
              key={item.id}
              className="flex items-center gap-4 p-4 sm:p-6"
            >
              {/* 商品图片 */}
              <Link
                href={`/products/${item.product.slug}`}
                className="shrink-0 w-20 h-20 bg-gray-100 rounded-lg overflow-hidden"
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="w-full h-full object-cover"
                />
              </Link>

              {/* 商品信息 */}
              <div className="flex-1 min-w-0">
                <Link
                  href={`/products/${item.product.slug}`}
                  className="font-medium text-gray-900 hover:text-blue-600 line-clamp-1"
                >
                  {item.product.name}
                </Link>
                <p className="text-sm text-gray-500 mt-0.5">
                  {item.product.category.name}
                </p>
                <p className="text-sm font-medium text-red-600 mt-1">
                  ¥{item.product.price.toFixed(2)}
                </p>
              </div>

              {/* 数量控制 */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    updateQuantity(item.id, item.quantity - 1)
                  }
                  disabled={item.quantity <= 1 || isUpdating}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-medium">
                  {isUpdating ? "..." : item.quantity}
                </span>
                <button
                  onClick={() =>
                    updateQuantity(item.id, item.quantity + 1)
                  }
                  disabled={
                    item.quantity >= item.product.stock || isUpdating
                  }
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>

              {/* 小计 */}
              <div className="text-right shrink-0 w-24 hidden sm:block">
                <p className="font-medium text-gray-900">
                  ¥{subtotal.toFixed(2)}
                </p>
              </div>

              {/* 删除 */}
              <button
                onClick={() => removeItem(item.id)}
                disabled={isUpdating}
                className="text-gray-400 hover:text-red-500 transition-colors disabled:opacity-40 shrink-0"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                  />
                </svg>
              </button>
            </div>
          )
        })}
      </div>

      {/* 底部结算栏 */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-gray-600">
            共 {items.reduce((s, i) => s + i.quantity, 0)} 件商品
          </span>
          <div className="text-right">
            <span className="text-gray-600">合计：</span>
            <span className="text-2xl font-bold text-red-600">
              ¥{total.toFixed(2)}
            </span>
          </div>
        </div>

        {checkoutError && (
          <div className="mb-3 bg-red-50 text-red-600 text-sm px-4 py-2 rounded-lg">
            {checkoutError}
          </div>
        )}

        {showCheckout ? (
          <div className="space-y-3">
            <input
              type="text"
              placeholder="收货地址"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="tel"
              placeholder="联系电话"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowCheckout(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                返回
              </button>
              <button
                onClick={handleCheckout}
                disabled={submitting}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {submitting ? "提交中..." : "确认下单"}
              </button>
            </div>
          </div>
        ) : (
          <button
            className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium text-lg hover:bg-blue-700 transition-colors"
            onClick={() => setShowCheckout(true)}
          >
            提交订单
          </button>
        )}
      </div>
    </div>
  )
}
