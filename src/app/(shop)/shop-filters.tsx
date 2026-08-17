"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useTransition } from "react"

interface Category {
  id: string
  name: string
  slug: string
  count: number
}

export function ShopFilters({
  categories,
  currentCategory,
  currentSearch,
}: {
  categories: Category[]
  currentCategory: string
  currentSearch: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  function updateParams(key: string, value: string) {
    const sp = new URLSearchParams(searchParams.toString())
    if (value) {
      sp.set(key, value)
    } else {
      sp.delete(key)
    }
    sp.delete("page") // 筛选时重置分页
    startTransition(() => {
      router.push(`/?${sp.toString()}`)
    })
  }

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    updateParams("search", (fd.get("search") as string) || "")
  }

  return (
    <div className="space-y-4">
      {/* 搜索框 */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          name="search"
          defaultValue={currentSearch}
          placeholder="搜索商品..."
          className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          type="submit"
          className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          搜索
        </button>
      </form>

      {/* 分类标签 */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => updateParams("category", "")}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
            !currentCategory
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          全部
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => updateParams("category", cat.slug)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              currentCategory === cat.slug
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {cat.name}
            <span className="ml-1 text-xs opacity-70">({cat.count})</span>
          </button>
        ))}
      </div>

      {isPending && (
        <div className="text-xs text-gray-400">加载中...</div>
      )}
    </div>
  )
}
