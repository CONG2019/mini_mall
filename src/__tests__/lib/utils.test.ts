import { describe, it, expect } from "vitest"
import { cn } from "@/lib/utils"

describe("cn", () => {
  it("合并单个类名", () => {
    expect(cn("foo")).toBe("foo")
  })

  it("合并多个类名", () => {
    expect(cn("foo", "bar")).toBe("foo bar")
  })

  it("过滤 falsy 值", () => {
    expect(cn("foo", false && "bar", null, undefined, "baz")).toBe("foo baz")
  })

  it("合并 Tailwind 冲突类（p-2 被 p-4 覆盖）", () => {
    expect(cn("p-2", "p-4")).toBe("p-4")
  })

  it("合并 Tailwind 冲突类（text-red 被 text-blue 覆盖）", () => {
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500")
  })

  it("不冲突的类共存", () => {
    expect(cn("p-4", "m-2")).toBe("p-4 m-2")
  })

  it("空输入返回空字符串", () => {
    expect(cn()).toBe("")
  })
})
