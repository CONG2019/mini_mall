import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { verifyPassword, setSession } from "@/lib/auth"

// POST /api/auth/login
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "请填写邮箱和密码" }, { status: 400 })
    }

    // 查找用户
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      // 不暴露"用户不存在"，统一返回"邮箱或密码错误"
      return NextResponse.json({ error: "邮箱或密码错误" }, { status: 401 })
    }

    // 验证密码
    const valid = await verifyPassword(password, user.password)
    if (!valid) {
      // 不暴露"密码错误"，统一返回"邮箱或密码错误"
      return NextResponse.json({ error: "邮箱或密码错误" }, { status: 401 })
    }

    // 写入 session cookie
    await setSession(user.id, user.role)

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error("POST /api/auth/login error:", error)
    return NextResponse.json({ error: "登录失败" }, { status: 500 })
  }
}
