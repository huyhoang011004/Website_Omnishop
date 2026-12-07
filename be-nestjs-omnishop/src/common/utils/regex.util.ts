/**
 * Escape ký tự đặc biệt trước khi đưa chuỗi người dùng vào MongoDB $regex, chống ReDoS.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
