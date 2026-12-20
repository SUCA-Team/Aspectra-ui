/**
 * Khu quản trị Giai đoạn 1 theo báo cáo Phụ lục C (Bảng C.1):
 * UC12 bảng điều khiển · UC15 sản phẩm và tồn kho · UC19 tài khoản và nhật ký thao tác ·
 * UC20–UC23 mô hình, lượt chạy và lịch chạy định kỳ.
 * Endpoint Giai đoạn 2 (UC11, UC13, UC14, UC17, UC18, UC05, UC09) chưa khai báo ở đây.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  toAdminProduct,
  toAdminUser,
  toAuditLog,
  toDashboard,
  toDiff,
  toModel,
  toModelsOverview,
  toMonitoring,
  toOps,
  toPage,
  toProductIn,
  toRun,
  toSchedule,
  toScheduleIn,
} from './adapters'
import { catalogKeys } from './catalog'
import { http } from './client'
import type {
  AdminProduct,
  AdminProductListParams,
  AdminUser,
  AdminUserListParams,
  AnalysisRun,
  AuditLog,
  CreateRunRequest,
  CreateStaffRequest,
  CreateStockMovementRequest,
  CreateStockMovementResponse,
  DashboardParams,
  ModelDecisionRequest,
  ModelMonitoring,
  ModelsOverview,
  ModelVersion,
  Page,
  AuditLogListParams,
  ProductStatus,
  PublishRunRequest,
  RunDiffReport,
  RunSchedule,
  StockMovement,
  UpdateUserRequest,
  UpsertProductRequest,
} from './types'
import type {
  AuditLogWire,
  DashboardWire,
  DiffOutWire,
  ModelApprovedWire,
  ModelOutWire,
  ModelsChangedWire,
  ModelsOverviewWire,
  ProductDetailWire,
  StockMovementCreatedWire,
  StockMovementWire,
  MonitoringPointWire,
  PageWire,
  RunOutWire,
  ScheduleOutWire,
  UserOutWire,
} from './wire'

export const adminApi = {
  // UC12
  dashboard: (params: DashboardParams) =>
    http.get<DashboardWire>('/dashboard/aspects', { params }).then((r) => toDashboard(r.data)),
  // UC15
  listProducts: (params: AdminProductListParams) =>
    http
      .get<PageWire<ProductDetailWire>>('/admin/products', { params })
      .then((r): Page<AdminProduct> => toPage(r.data, toAdminProduct)),
  getProduct: (id: number) =>
    http.get<ProductDetailWire>(`/admin/products/${id}`).then((r) => toAdminProduct(r.data)),
  createProduct: (body: UpsertProductRequest) =>
    http
      .post<ProductDetailWire>('/admin/products', toProductIn(body))
      .then((r) => toAdminProduct(r.data)),
  updateProduct: (id: number, body: UpsertProductRequest) =>
    http
      .put<ProductDetailWire>(`/admin/products/${id}`, toProductIn(body))
      .then((r) => toAdminProduct(r.data)),
  setProductStatus: (id: number, status: ProductStatus) =>
    http
      .patch<ProductDetailWire>(`/admin/products/${id}/status`, { status })
      .then((r) => toAdminProduct(r.data)),
  listStockMovements: (id: number): Promise<StockMovement[]> =>
    http
      .get<StockMovementWire[]>(`/admin/products/${id}/stock-movements`)
      .then((r) => r.data),
  createStockMovement: (id: number, body: CreateStockMovementRequest) =>
    http
      .post<StockMovementCreatedWire>(`/admin/products/${id}/stock-movements`, body)
      .then((r): CreateStockMovementResponse => r.data),
  // UC19
  listUsers: (params: AdminUserListParams) =>
    http
      .get<PageWire<UserOutWire>>('/admin/users', { params })
      .then((r): Page<AdminUser> => toPage(r.data, toAdminUser)),
  createStaff: (body: CreateStaffRequest) =>
    http.post<UserOutWire>('/admin/users', body).then((r) => toAdminUser(r.data)),
  updateUser: (id: number, body: UpdateUserRequest) =>
    http.patch<UserOutWire>(`/admin/users/${id}`, body).then((r) => toAdminUser(r.data)),
  listAuditLogs: (params: AuditLogListParams) =>
    http
      .get<PageWire<AuditLogWire>>('/admin/audit-logs', { params })
      .then((r): Page<AuditLog> => toPage(r.data, toAuditLog)),
  // UC20, UC22
  /** Kèm chỉ số vận hành của phiên bản đang hoạt động, lấy từ lượt batch gần nhất. */
  listModels: async (): Promise<ModelsOverview> => {
    const overview = toModelsOverview((await http.get<ModelsOverviewWire>('/admin/models')).data)
    const active = overview.items.find((m) => m.status === 'active')
    if (active) active.ops = toOps(await adminApi.getModelMonitoring(active.id))
    return overview
  },
  getModel: (id: number) =>
    http.get<ModelOutWire>(`/admin/models/${id}`).then((r) => toModel(r.data)),
  approveModel: (id: number, body: ModelDecisionRequest) =>
    http
      .post<ModelApprovedWire>(`/admin/models/${id}/approve`, body)
      .then((r): { models: ModelVersion[]; run: AnalysisRun } => ({
        models: r.data.models.map(toModel),
        run: toRun(r.data.run),
      })),
  rejectModel: (id: number, body: ModelDecisionRequest) =>
    http
      .post<ModelsChangedWire>(`/admin/models/${id}/reject`, body)
      .then((r) => ({ models: r.data.models.map(toModel) })),
  restoreModel: (id: number, body: ModelDecisionRequest) =>
    http
      .post<ModelsChangedWire>(`/admin/models/${id}/restore`, body)
      .then((r) => ({ models: r.data.models.map(toModel) })),
  /** Chỉ số theo dõi qua các lượt của một phiên bản (UC20, Bảng 5.55). Backend đã có. */
  getModelMonitoring: (id: number): Promise<ModelMonitoring> =>
    http
      .get<MonitoringPointWire[]>(`/admin/models/${id}/monitoring`)
      .then((r) => toMonitoring(r.data)),
  // UC21, UC23
  /** Backend phân trang, tối đa 50 lượt mỗi trang; lịch sử ở MH-23 lấy 50 lượt mới nhất. */
  listRuns: (): Promise<AnalysisRun[]> =>
    http
      .get<PageWire<RunOutWire>>('/admin/runs', { params: { size: 50 } })
      .then((r) => r.data.items.map(toRun)),
  createRun: (body: CreateRunRequest) =>
    http.post<RunOutWire>('/admin/runs', body).then((r) => toRun(r.data)),
  getRunDiff: (id: number): Promise<RunDiffReport> =>
    http.get<DiffOutWire>(`/admin/runs/${id}/diff`).then((r) => toDiff(r.data)),
  publishRun: (id: number, body: PublishRunRequest) =>
    http.post<RunOutWire>(`/admin/runs/${id}/publish`, body).then((r) => toRun(r.data)),
  rejectRun: (id: number, body: ModelDecisionRequest) =>
    http.post<RunOutWire>(`/admin/runs/${id}/reject`, body).then((r) => toRun(r.data)),
  getSchedule: (): Promise<RunSchedule> =>
    http.get<ScheduleOutWire>('/admin/runs/schedule').then((r) => toSchedule(r.data)),
  updateSchedule: (body: RunSchedule) =>
    http
      .put<ScheduleOutWire>('/admin/runs/schedule', toScheduleIn(body))
      .then((r) => toSchedule(r.data)),
}

export const adminKeys = {
  dashboard: (params: DashboardParams) => ['dashboard', params] as const,
  products: ['admin', 'products'] as const,
  productList: (params: AdminProductListParams) => [...adminKeys.products, 'list', params] as const,
  product: (id: number) => [...adminKeys.products, 'detail', id] as const,
  stock: (id: number) => [...adminKeys.products, 'stock', id] as const,
  users: ['admin', 'users'] as const,
  userList: (params: AdminUserListParams) => [...adminKeys.users, params] as const,
  auditLogs: (params: AuditLogListParams) => ['admin', 'audit-logs', params] as const,
  models: ['admin', 'models'] as const,
  monitoring: (id: number) => [...adminKeys.models, 'monitoring', id] as const,
  runs: ['admin', 'runs'] as const,
  runDiff: (id: number) => [...adminKeys.runs, 'diff', id] as const,
  schedule: ['admin', 'runs', 'schedule'] as const,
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

function useInvalidateUsers() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.users })
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
  }
}

/** Mật khẩu ban đầu tối thiểu 8 ký tự (422). 409 EMAIL_EXISTS. */
export function useCreateStaff() {
  const onSuccess = useInvalidateUsers()
  return useMutation({ mutationFn: adminApi.createStaff, onSuccess })
}

/** 422 SELF_CHANGE khi tự khóa / tự đổi vai trò (UC19 luồng 3a). */
export function useUpdateUser() {
  const onSuccess = useInvalidateUsers()
  return useMutation({
    mutationFn: (v: { id: number; body: UpdateUserRequest }) => adminApi.updateUser(v.id, v.body),
    onSuccess,
  })
}

/** Nhật ký thao tác trên MH-21, mới nhất trước. */
export function useAuditLogs(params: AuditLogListParams) {
  return useQuery({
    queryKey: adminKeys.auditLogs(params),
    queryFn: () => adminApi.listAuditLogs(params),
    placeholderData: keepPreviousData,
  })
}

// ───── UC20–UC23 ─────
/** `enabled = false` khi backend chưa có GET /admin/models (BE-23). */
export function useModels(enabled = true) {
  return useQuery({ queryKey: adminKeys.models, queryFn: adminApi.listModels, enabled })
}

/** Làm mới cùng danh sách phiên bản: lượt chạy mới thêm một điểm vào mỗi chỉ số. */
export function useModelMonitoring(id: number | undefined) {
  return useQuery({
    queryKey: adminKeys.monitoring(id ?? 0),
    queryFn: () => adminApi.getModelMonitoring(id!),
    enabled: id !== undefined,
  })
}

/** Đang có lượt chạy thì tự tải lại để cập nhật tiến độ (MH-23). */
export function useRuns() {
  return useQuery({
    queryKey: adminKeys.runs,
    queryFn: adminApi.listRuns,
    refetchInterval: (query) =>
      query.state.data?.some((r) => r.status === 'running') ? 1000 : false,
  })
}

export function useRunDiff(id: number | null) {
  return useQuery({
    queryKey: adminKeys.runDiff(id ?? 0),
    queryFn: () => adminApi.getRunDiff(id!),
    enabled: id !== null,
  })
}

export function useRunSchedule() {
  return useQuery({ queryKey: adminKeys.schedule, queryFn: adminApi.getSchedule })
}

/** Bật, tắt, đổi chu kỳ (ngày) hoặc giờ chạy (UC21). 422 khi chu kỳ ngoài 1–365. */
export function useUpdateRunSchedule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: adminApi.updateSchedule,
    onSuccess: (schedule) => queryClient.setQueryData(adminKeys.schedule, schedule),
  })
}

function useInvalidateModelCycle() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.models })
    void queryClient.invalidateQueries({ queryKey: adminKeys.runs })
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
  }
}

/**
 * 409 RUN_IN_PROGRESS khi đang có lượt khác chạy (UC21 luồng 1a); 409 PUBLISH_PENDING khi chạy
 * đánh giá mới lúc còn lượt chờ công bố (luồng 1b).
 */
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

/**
 * Khôi phục phiên bản đã ngừng dùng về ứng viên, sau đó đi qua đúng hai điểm duyệt như mô hình mới
 * (UC20). 409 INVALID_TRANSITION khi phiên bản không ở trạng thái ngừng dùng.
 */
export function useRestoreModel() {
  const onSuccess = useInvalidateModelCycle()
  return useMutation({
    mutationFn: (v: { id: number; note?: string }) => adminApi.restoreModel(v.id, { note: v.note }),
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
