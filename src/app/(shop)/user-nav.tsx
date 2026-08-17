"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import Link from "next/link"

interface User {
  id: string
  name: string | null
  email: string
  role: string
}

export function UserNav({ user }: { user: User | null }) {
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await fetch("/api/auth/logout", { method: "POST" })
      router.push("/")
      router.refresh()
    } finally {
      setLoggingOut(false)
    }
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="px-3 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
        >
          登录
        </Link>
        <Link
          href="/register"
          className="px-3 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          注册
        </Link>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-gray-600">
        {user.name || user.email}
      </span>
      <button
        onClick={handleLogout}
        disabled={loggingOut}
        className="px-3 py-1.5 text-sm font-medium text-gray-500 hover:text-red-600 transition-colors disabled:opacity-50"
      >
        {loggingOut ? "退出中..." : "退出"}
      </button>
    </div>
  )
}
