import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"

export async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user) {
    return { user: null, error: NextResponse.json({ error: "请先登录" }, { status: 401 }) }
  }
  if (user.role !== "admin") {
    return { user: null, error: NextResponse.json({ error: "无权限访问" }, { status: 403 }) }
  }
  return { user, error: null }
}
