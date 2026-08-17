import { PrismaClient } from "../generated/prisma/client"
import path from "path"

// Prisma 6 新 client 不再自动加载 .env 文件
// 在服务端显式解析数据库路径，确保 Prisma 能找到 SQLite 文件
function getDatabaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL
  // 回退：从 .env 文件中读取（仅服务端执行）
  try {
    const fs = require("fs") as typeof import("fs")
    const envPath = path.resolve(process.cwd(), ".env")
    const envContent = fs.readFileSync(envPath, "utf-8")
    const match = envContent.match(/^DATABASE_URL="?(.+?)"?\s*$/m)
    if (match) return match[1]
  } catch {
    // .env 不存在或无法读取
  }
  // 最终回退：使用相对于 schema 文件的默认路径
  return "file:./dev.db"
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: getDatabaseUrl(),
  })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
