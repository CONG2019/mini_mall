import { describe, it, expect } from "vitest"
import { calcDiscount } from "@/lib/member"

describe("calcDiscount", () => {
  it("无消费记录返回原价", () => {
    expect(calcDiscount(0)).toBe(1.0)
  })

  it("消费 1000 返回原价", () => {
    expect(calcDiscount(1000)).toBe(1.0)
  })

  it("消费 8000 返回 9.8 折", () => {
    expect(calcDiscount(8000)).toBe(0.98)
  })

  it("消费 50000 返回 9.8 折", () => {
    expect(calcDiscount(50000)).toBe(0.98)
  })

  it("消费 80000 返回 9.5 折", () => {
    expect(calcDiscount(80000)).toBe(0.95)
  })

  it("消费 500000 返回 9.5 折", () => {
    expect(calcDiscount(500000)).toBe(0.95)
  })

  it("消费 800000 返回 9 折", () => {
    expect(calcDiscount(800000)).toBe(0.9)
  })

  it("消费 1000000 返回 9 折", () => {
    expect(calcDiscount(1000000)).toBe(0.9)
  })

  it("负数返回原价", () => {
    expect(calcDiscount(-100)).toBe(1.0)
  })
})
