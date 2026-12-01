import { useEffect, useState } from 'react'

/** Giá trị chỉ đổi sau khi ngừng thay đổi một khoảng (ms). */
export function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}
