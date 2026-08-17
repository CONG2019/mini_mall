import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"

// GET /api/auth/me - 获取当前用户信息
export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 })
    }
    return NextResponse.json({ user })
  } catch (error) {
    console.error("GET /api/auth/me error:", error)
    return NextResponse.json({ error: "获取用户信息失败" }, { status: 500 })
  }
}
