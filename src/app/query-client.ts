import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/errors'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Thống kê khía cạnh chỉ đổi sau mỗi lượt batch → cache 1 phút là đủ.
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      // Không thử lại với lỗi phía client (4xx); chỉ thử lại lỗi mạng / 5xx tối đa 2 lần.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) &&
        failureCount < 2,
    },
  },
})
