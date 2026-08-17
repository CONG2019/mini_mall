import { NextResponse } from "next/server"
import { clearSession } from "@/lib/auth"

// POST /api/auth/logout - 退出登录
export async function POST() {
  try {
    await clearSession()
    return NextResponse.json({ message: "已退出登录" })
  } catch (error) {
    console.error("POST /api/auth/logout error:", error)
    return NextResponse.json({ error: "退出登录失败" }, { status: 500 })
  }
}
