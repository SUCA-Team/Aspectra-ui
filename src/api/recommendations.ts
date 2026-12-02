/** UC04 — gợi ý theo khía cạnh ưu tiên (tính năng lõi). */
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { toRecommendations } from './adapters'
import { http } from './client'
import type { RecommendationParams } from './types'
import type { RecommendationWire } from './wire'

export const recommendationApi = {
  list: (params: RecommendationParams) =>
    http
      .get<RecommendationWire[]>('/recommendations', { params })
      .then((r) => toRecommendations(r.data)),
}

export const recommendationKeys = {
  list: (params: RecommendationParams) => ['recommendations', params] as const,
}

/** Không gọi API khi chưa chọn khía cạnh nào (UC04 luồng 3a — backend sẽ trả 422). */
export function useRecommendations(params: RecommendationParams) {
  return useQuery({
    queryKey: recommendationKeys.list(params),
    queryFn: () => recommendationApi.list(params),
    enabled: params.aspects.length > 0,
    placeholderData: keepPreviousData,
  })
}
