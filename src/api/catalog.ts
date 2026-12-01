/** UC01, UC02, UC03 — danh mục, chi tiết sản phẩm, thống kê khía cạnh, đánh giá. */
import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import type { AspectCode, Polarity } from '@/constants/aspects'
import { http } from './client'
import type {
  AspectInfo,
  AspectStat,
  Brand,
  Page,
  ProductDetail,
  ProductListParams,
  ProductSummary,
  Review,
  ReviewListParams,
} from './types'

export const catalogApi = {
  listProducts: (params: ProductListParams) =>
    http.get<Page<ProductSummary>>('/products', { params }).then((r) => r.data),
  listBrands: () => http.get<Brand[]>('/brands').then((r) => r.data),
  getProduct: (id: number) => http.get<ProductDetail>(`/products/${id}`).then((r) => r.data),
  getProductAspects: (id: number) =>
    http.get<AspectStat[]>(`/products/${id}/aspects`).then((r) => r.data),
  listProductReviews: (id: number, params: ReviewListParams) =>
    http.get<Page<Review>>(`/products/${id}/reviews`, { params }).then((r) => r.data),
  listAspects: () => http.get<AspectInfo[]>('/aspects').then((r) => r.data),
}

export const catalogKeys = {
  all: ['catalog'] as const,
  products: (params: ProductListParams) => [...catalogKeys.all, 'products', params] as const,
  brands: () => [...catalogKeys.all, 'brands'] as const,
  product: (id: number) => [...catalogKeys.all, 'product', id] as const,
  productAspects: (id: number) => [...catalogKeys.product(id), 'aspects'] as const,
  productReviews: (id: number, params: ReviewListParams) =>
    [...catalogKeys.product(id), 'reviews', params] as const,
  aspects: () => [...catalogKeys.all, 'aspects'] as const,
}

export const productsQuery = (params: ProductListParams) =>
  queryOptions({
    queryKey: catalogKeys.products(params),
    queryFn: () => catalogApi.listProducts(params),
    placeholderData: keepPreviousData,
  })

export const productQuery = (id: number) =>
  queryOptions({ queryKey: catalogKeys.product(id), queryFn: () => catalogApi.getProduct(id) })

export function useProducts(params: ProductListParams) {
  return useQuery(productsQuery(params))
}

export function useBrands() {
  return useQuery({
    queryKey: catalogKeys.brands(),
    queryFn: catalogApi.listBrands,
    staleTime: Infinity,
  })
}

export function useProduct(id: number) {
  return useQuery(productQuery(id))
}

export const productAspectsQuery = (id: number) =>
  queryOptions({
    queryKey: catalogKeys.productAspects(id),
    queryFn: () => catalogApi.getProductAspects(id),
  })

export function useProductAspects(id: number, enabled = true) {
  return useQuery({ ...productAspectsQuery(id), enabled })
}

export function useProductReviews(id: number, params: ReviewListParams) {
  return useQuery({
    queryKey: catalogKeys.productReviews(id, params),
    queryFn: () => catalogApi.listProductReviews(id, params),
    placeholderData: keepPreviousData,
  })
}

/** Hai đánh giá mới nhất theo một khía cạnh và một cực để trích dẫn; cực không có lượt nào thì không gọi. */
export function useReviewQuotes(
  id: number,
  aspect: AspectCode,
  polarity: Polarity,
  enabled: boolean,
) {
  const params: ReviewListParams = { aspect, polarity, page: 1, size: 2 }
  return useQuery({
    queryKey: catalogKeys.productReviews(id, params),
    queryFn: () => catalogApi.listProductReviews(id, params),
    select: (page) => page.items,
    enabled,
  })
}

export function useAspects() {
  return useQuery({
    queryKey: catalogKeys.aspects(),
    queryFn: catalogApi.listAspects,
    staleTime: Infinity,
  })
}
