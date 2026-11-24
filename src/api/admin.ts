/**
 * Khu quản trị Giai đoạn 1 theo báo cáo Phụ lục C (Bảng C.1):
 * UC12 bảng điều khiển · UC15 sản phẩm và tồn kho · UC19 tài khoản · UC20–UC23 mô hình và lượt chạy.
 * Endpoint Giai đoạn 2 (UC11, UC13, UC14, UC17, UC18, UC05, UC09) chưa khai báo ở đây.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { catalogKeys } from './catalog'
import { http } from './client'
import type {
  AdminProduct,
  AdminProductListParams,
  AdminUser,
  AdminUserListParams,
  AnalysisRun,
  CreateRunRequest,
  CreateStaffRequest,
  CreateStockMovementRequest,
  CreateStockMovementResponse,
  DashboardParams,
  DashboardResponse,
  ModelDecisionRequest,
  ModelVersion,
  Page,
  ProductStatus,
  PublishRunRequest,
  RunDiffReport,
  StockMovement,
  UpdateUserRequest,
  UpsertProductRequest,
} from './types'

export const adminApi = {
  // UC12
  dashboard: (params: DashboardParams) =>
    http.get<DashboardResponse>('/dashboard/aspects', { params }).then((r) => r.data),
  // UC15
  listProducts: (params: AdminProductListParams) =>
    http.get<Page<AdminProduct>>('/admin/products', { params }).then((r) => r.data),
  getProduct: (id: number) => http.get<AdminProduct>(`/admin/products/${id}`).then((r) => r.data),
  createProduct: (body: UpsertProductRequest) =>
    http.post<AdminProduct>('/admin/products', body).then((r) => r.data),
  updateProduct: (id: number, body: UpsertProductRequest) =>
    http.put<AdminProduct>(`/admin/products/${id}`, body).then((r) => r.data),
  setProductStatus: (id: number, status: ProductStatus) =>
    http.patch<AdminProduct>(`/admin/products/${id}/status`, { status }).then((r) => r.data),
  listStockMovements: (id: number) =>
    http.get<StockMovement[]>(`/admin/products/${id}/stock-movements`).then((r) => r.data),
  createStockMovement: (id: number, body: CreateStockMovementRequest) =>
    http
      .post<CreateStockMovementResponse>(`/admin/products/${id}/stock-movements`, body)
      .then((r) => r.data),
  // UC19
  listUsers: (params: AdminUserListParams) =>
    http.get<Page<AdminUser>>('/admin/users', { params }).then((r) => r.data),
  createStaff: (body: CreateStaffRequest) =>
    http.post<AdminUser>('/admin/users', body).then((r) => r.data),
  updateUser: (id: number, body: UpdateUserRequest) =>
    http.patch<AdminUser>(`/admin/users/${id}`, body).then((r) => r.data),
  // UC20, UC22
  listModels: () => http.get<ModelVersion[]>('/admin/models').then((r) => r.data),
  getModel: (id: number) => http.get<ModelVersion>(`/admin/models/${id}`).then((r) => r.data),
  approveModel: (id: number, body: ModelDecisionRequest) =>
    http
      .post<{ models: ModelVersion[]; run: AnalysisRun }>(`/admin/models/${id}/approve`, body)
      .then((r) => r.data),
  rejectModel: (id: number, body: ModelDecisionRequest) =>
    http.post<{ models: ModelVersion[] }>(`/admin/models/${id}/reject`, body).then((r) => r.data),
  // UC21, UC23
  listRuns: () => http.get<AnalysisRun[]>('/admin/runs').then((r) => r.data),
  createRun: (body: CreateRunRequest) =>
    http.post<AnalysisRun>('/admin/runs', body).then((r) => r.data),
  getRunDiff: (id: number) => http.get<RunDiffReport>(`/admin/runs/${id}/diff`).then((r) => r.data),
  publishRun: (id: number, body: PublishRunRequest) =>
    http.post<AnalysisRun>(`/admin/runs/${id}/publish`, body).then((r) => r.data),
  rejectRun: (id: number, body: ModelDecisionRequest) =>
    http.post<AnalysisRun>(`/admin/runs/${id}/reject`, body).then((r) => r.data),
}

export const adminKeys = {
  dashboard: (params: DashboardParams) => ['dashboard', params] as const,
  products: ['admin', 'products'] as const,
  productList: (params: AdminProductListParams) => [...adminKeys.products, 'list', params] as const,
  product: (id: number) => [...adminKeys.products, 'detail', id] as const,
  stock: (id: number) => [...adminKeys.products, 'stock', id] as const,
  users: ['admin', 'users'] as const,
  userList: (params: AdminUserListParams) => [...adminKeys.users, params] as const,
  models: ['admin', 'models'] as const,
  runs: ['admin', 'runs'] as const,
  runDiff: (id: number) => [...adminKeys.runs, 'diff', id] as const,
}

// ───── UC12 ─────
export function useDashboard(params: DashboardParams) {
  return useQuery({
    queryKey: adminKeys.dashboard(params),
    queryFn: () => adminApi.dashboard(params),
    placeholderData: keepPreviousData,
  })
}

// ───── UC15 ─────
export function useAdminProducts(params: AdminProductListParams) {
  return useQuery({
    queryKey: adminKeys.productList(params),
    queryFn: () => adminApi.listProducts(params),
    placeholderData: keepPreviousData,
  })
}

export function useAdminProduct(id: number | null) {
  return useQuery({
    queryKey: adminKeys.product(id ?? 0),
    queryFn: () => adminApi.getProduct(id!),
    enabled: id !== null,
  })
}

function useInvalidateProducts() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.products })
    void queryClient.invalidateQueries({ queryKey: catalogKeys.all })
  }
}

/** 409 SKU_EXISTS, 422 theo trường (giá ≤ 0…). */
export function useSaveProduct(id: number | null) {
  const invalidate = useInvalidateProducts()
  return useMutation({
    mutationFn: (body: UpsertProductRequest) =>
      id === null ? adminApi.createProduct(body) : adminApi.updateProduct(id, body),
    onSuccess: invalidate,
  })
}

/** Ngừng kinh doanh có bước xác nhận ở giao diện (UC15 luồng 2a). */
export function useSetProductStatus(id: number) {
  const invalidate = useInvalidateProducts()
  return useMutation({
    mutationFn: (status: ProductStatus) => adminApi.setProductStatus(id, status),
    onSuccess: invalidate,
  })
}

export function useStockMovements(id: number) {
  return useQuery({ queryKey: adminKeys.stock(id), queryFn: () => adminApi.listStockMovements(id) })
}

/** 409 NEGATIVE_STOCK khi điều chỉnh làm tồn kho âm (UC15 luồng 4a). */
export function useCreateStockMovement(id: number) {
  const invalidate = useInvalidateProducts()
  return useMutation({
    mutationFn: (body: CreateStockMovementRequest) => adminApi.createStockMovement(id, body),
    onSuccess: invalidate,
  })
}

// ───── UC19 ─────
export function useAdminUsers(params: AdminUserListParams) {
  return useQuery({
    queryKey: adminKeys.userList(params),
    queryFn: () => adminApi.listUsers(params),
    placeholderData: keepPreviousData,
  })
}

/** 409 EMAIL_EXISTS. */
export function useCreateStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: adminApi.createStaff,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: adminKeys.users }),
  })
}

/** 422 SELF_CHANGE khi tự khóa / tự đổi vai trò (UC19 luồng 3a). */
export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: number; body: UpdateUserRequest }) => adminApi.updateUser(v.id, v.body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: adminKeys.users }),
  })
}

// ───── UC20–UC23 ─────
export function useModels() {
  return useQuery({ queryKey: adminKeys.models, queryFn: adminApi.listModels })
}

export function useRuns() {
  return useQuery({ queryKey: adminKeys.runs, queryFn: adminApi.listRuns })
}

export function useRunDiff(id: number | null) {
  return useQuery({
    queryKey: adminKeys.runDiff(id ?? 0),
    queryFn: () => adminApi.getRunDiff(id!),
    enabled: id !== null,
  })
}

function useInvalidateModelCycle() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.models })
    void queryClient.invalidateQueries({ queryKey: adminKeys.runs })
  }
}

/** 409 RUN_IN_PROGRESS khi đang có lượt khác chạy (UC21 luồng 1a). */
export function useCreateRun() {
  const onSuccess = useInvalidateModelCycle()
  return useMutation({ mutationFn: adminApi.createRun, onSuccess })
}

/** Điểm duyệt thứ nhất (UC22). */
export function useModelDecision() {
  const onSuccess = useInvalidateModelCycle()
  return useMutation({
    mutationFn: (v: { id: number; approve: boolean; note?: string }) =>
      v.approve
        ? adminApi.approveModel(v.id, { note: v.note })
        : adminApi.rejectModel(v.id, { note: v.note }),
    onSuccess,
  })
}

/** Điểm duyệt thứ hai (UC23). 409 SAMPLE_CHECK_REQUIRED khi chưa xác nhận đã kiểm mẫu. */
export function useRunDecision() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateModelCycle()
  return useMutation({
    mutationFn: (v: { id: number; publish: boolean; sample_checked?: boolean; note?: string }) =>
      v.publish
        ? adminApi.publishRun(v.id, { sample_checked: Boolean(v.sample_checked), note: v.note })
        : adminApi.rejectRun(v.id, { note: v.note }),
    onSuccess: () => {
      invalidate()
      // Công bố lượt mới → cửa hàng, gợi ý, bảng điều khiển đọc số liệu mới.
      void queryClient.invalidateQueries({ queryKey: catalogKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['recommendations'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
