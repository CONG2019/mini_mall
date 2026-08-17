import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { CartContent } from "./cart-content"

export const metadata = {
  title: "购物车 - Mini Mall",
}

export default async function CartPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect("/login")
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">我的购物车</h1>
      <CartContent />
    </div>
  )
}
