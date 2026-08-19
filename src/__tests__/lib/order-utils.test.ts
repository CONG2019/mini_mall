import { describe, it, expect } from "vitest"
import { STATUS_MAP, formatTime } from "@/lib/order-utils"

describe("STATUS_MAP", () => {
  it("包含所有订单状态", () => {
    expect(STATUS_MAP).toHaveProperty("pending")
    expect(STATUS_MAP).toHaveProperty("paid")
    expect(STATUS_MAP).toHaveProperty("shipped")
    expect(STATUS_MAP).toHaveProperty("completed")
    expect(STATUS_MAP).toHaveProperty("cancelled")
  })

  it("每个状态都有 label 和 color", () => {
    Object.values(STATUS_MAP).forEach((status) => {
      expect(status).toHaveProperty("label")
      expect(status).toHaveProperty("color")
      expect(typeof status.label).toBe("string")
      expect(typeof status.color).toBe("string")
    })
  })

  it("待支付状态显示正确中文", () => {
    expect(STATUS_MAP.pending.label).toBe("待支付")
  })
})

describe("formatTime", () => {
  it("格式化 Date 对象", () => {
    const date = new Date("2025-01-15T10:30:00")
    const result = formatTime(date)
    expect(result).toContain("2025")
    expect(result).toContain("01")
    expect(result).toContain("15")
  })

  it("格式化日期字符串", () => {
    const result = formatTime("2025-06-20T14:00:00")
    expect(result).toContain("2025")
    expect(result).toContain("06")
    expect(result).toContain("20")
  })
})
