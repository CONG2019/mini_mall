import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/app/api/admin/auth"
import { notFound, redirect } from "next/navigation"
import { ProductForm } from "../product-form"

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const admin = await requireAdmin()
  if (admin.error) redirect("/login")

  const { id } = await params
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ])

  if (!product) notFound()

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">编辑商品</h1>
      <ProductForm product={product} categories={categories} />
    </div>
  )
}
