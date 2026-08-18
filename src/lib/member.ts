/**
 * 根据累计消费金额计算会员折扣率
 * 8000 → 9.8折 | 80000 → 9.5折 | 800000 → 9折
 */
export function calcDiscount(totalSpent: number): number {
  if (totalSpent >= 800000) return 0.9
  if (totalSpent >= 80000) return 0.95
  if (totalSpent >= 8000) return 0.98
  return 1.0
}
