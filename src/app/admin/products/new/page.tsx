import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/app/api/admin/auth"
import { redirect } from "next/navigation"
import { ProductForm } from "../product-form"

export default async function NewProductPage() {
  const admin = await requireAdmin()
  if (admin.error) redirect("/login")

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">新增商品</h1>
      <ProductForm categories={categories} />
    </div>
  )
}
