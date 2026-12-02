import type { ComponentType } from 'react'
import { createBrowserRouter, Outlet, type RouteObject } from 'react-router'
import { BACKEND, type BackendFeature } from '@/config/backend'
import type { StaffAreaId } from '@/constants/roles'
import { ShopLayout } from '@/layouts/ShopLayout'
import { StaffLayout } from '@/layouts/StaffLayout'
import {
  BackendPendingPage,
  ForbiddenPage,
  NotFoundPage,
  RouteErrorPage,
} from '@/pages/StatusPages'
import { RequireArea } from './guards'

/**
 * Tách code theo trang: mỗi page là một chunk riêng, chỉ tải khi vào. `needs`: phần backend trang
 * cần; nối backend thật mà chưa có thì hiện trang chờ thay vì gọi API không tồn tại.
 */
const page = (
  load: () => Promise<{ default: ComponentType }>,
  needs?: BackendFeature,
): Pick<RouteObject, 'lazy'> => ({
  lazy: async () =>
    needs && !BACKEND[needs]
      ? { Component: BackendPendingPage }
      : { Component: (await load()).default },
})

const staffArea = (area: StaffAreaId, children: RouteObject[]): RouteObject => ({
  path: area,
  element: (
    <RequireArea area={area}>
      <StaffLayout area={area} />
    </RequireArea>
  ),
  children,
})

/**
 * Sơ đồ đường dẫn theo sitemap sáu khu (báo cáo mục 5.3.2, Hình 5.9) và src/app/screens.ts.
 * Quyền vào khu lấy từ RACI (Bảng 5.18), cấu hình ở src/constants/roles.ts.
 */
export const routes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    // Khung trống trong lúc tải chunk trang đầu tiên (route lazy).
    hydrateFallbackElement: <div className="min-h-screen bg-page" />,
    children: [
      {
        element: <ShopLayout />,
        children: [
          // ───────── Khu mua sắm: công khai ─────────
          { index: true, ...page(() => import('@/pages/shop/HomePage')) }, // MH-01
          { path: 'products/:productId', ...page(() => import('@/pages/shop/ProductDetailPage')) }, // MH-02
          { path: 'recommend', ...page(() => import('@/pages/shop/RecommendPage')) }, // MH-03
          { path: 'analyze', ...page(() => import('@/pages/shop/AnalyzePage')) }, // MH-04
          { path: 'login', ...page(() => import('@/pages/shop/AuthPage')) }, // MH-05
          { path: 'register', ...page(() => import('@/pages/shop/AuthPage')) }, // MH-05
          { path: 'terms', ...page(() => import('@/pages/shop/TermsPage')) }, // Điều khoản (mục 4.1.4)
          { path: 'compare', ...page(() => import('@/pages/shop/ComparePage')) }, // So sánh (UC05)
          { path: 'saved', ...page(() => import('@/pages/shop/SavedPage')) }, // Đã lưu
          { path: 'contact', ...page(() => import('@/pages/shop/ContactPage')) }, // Liên hệ (BS-47)

          // ───────── Khu tài khoản người mua: chỉ vai trò buyer ─────────
          // UC24 luồng 1a: chưa đăng nhập → /login?next=… rồi quay lại.
          {
            element: (
              <RequireArea area="account">
                <Outlet />
              </RequireArea>
            ),
            children: [
              { path: 'cart', ...page(() => import('@/pages/shop/CartPage')) }, // MH-06
              { path: 'checkout', ...page(() => import('@/pages/shop/CheckoutPage')) }, // MH-07
              { path: 'payment/:paymentId', ...page(() => import('@/pages/shop/PaymentSimPage')) }, // MH-08
              // Backend trả redirect_url dạng /thanh-toan/{payment_id} (MOCK_PAY_PAGE_PREFIX, BE-02).
              {
                path: 'thanh-toan/:paymentId',
                ...page(() => import('@/pages/shop/PaymentSimPage')),
              },
              {
                path: 'checkout/result/:orderId',
                ...page(() => import('@/pages/shop/OrderResultPage')),
              }, // MH-09
              { path: 'account/orders', ...page(() => import('@/pages/shop/MyOrdersPage')) }, // MH-10
              {
                path: 'account/orders/:orderId',
                ...page(() => import('@/pages/shop/MyOrdersPage')),
              }, // MH-10
              {
                path: 'account/order-items/:orderItemId/review',
                ...page(() => import('@/pages/shop/WriteReviewPage'), 'writeReview'),
              }, // MH-11
              { path: 'support', ...page(() => import('@/pages/shop/SupportPage')) }, // MH-14 (GĐ2)
            ],
          },

          { path: '403', element: <ForbiddenPage /> },
          ...(import.meta.env.DEV
            ? [{ path: 'dev/screens', ...page(() => import('@/pages/DevScreensPage')) }]
            : []),
          { path: '*', element: <NotFoundPage /> },
        ],
      },

      // ───────── Bốn khu nhân viên (StaffLayout dùng chung) ─────────
      staffArea('sales', [
        { path: 'orders', ...page(() => import('@/pages/sales/OrdersPage'), 'salesOrders') }, // MH-12
        {
          path: 'orders/:orderId',
          ...page(() => import('@/pages/sales/OrderDetailPage'), 'salesOrders'),
        }, // MH-13
      ]),
      staffArea('category', [
        {
          path: 'overview',
          ...page(() => import('@/pages/category/FeedbackOverviewPage'), 'dashboard'),
        }, // MH-15
        {
          path: 'products',
          ...page(() => import('@/pages/category/ProductsPage'), 'productAdmin'),
        }, // MH-16
        {
          path: 'products/new',
          ...page(() => import('@/pages/category/ProductEditorPage'), 'productAdmin'),
        }, // MH-17
        {
          path: 'products/:productId/edit',
          ...page(() => import('@/pages/category/ProductEditorPage'), 'productAdmin'),
        }, // MH-17
        {
          path: 'reviews',
          ...page(() => import('@/pages/cs/ReviewSearchPage'), 'reviewSearch'),
        }, // MH-18
      ]),
      staffArea('cs', [
        {
          path: 'reviews',
          ...page(() => import('@/pages/cs/ReviewSearchPage'), 'reviewSearch'),
        }, // MH-18
        {
          path: 'moderation',
          ...page(() => import('@/pages/cs/ModerationQueuePage'), 'moderation'),
        }, // MH-19 (GĐ2)
        { path: 'tickets', ...page(() => import('@/pages/cs/TicketsPage')) }, // MH-20 (GĐ2)
      ]),
      staffArea('admin', [
        { path: 'accounts', ...page(() => import('@/pages/admin/AccountsPage')) }, // MH-21
        { path: 'models', ...page(() => import('@/pages/admin/ModelsPage'), 'models') }, // MH-22
        { path: 'runs', ...page(() => import('@/pages/admin/AnalysisRunsPage')) }, // MH-23
      ]),
    ],
  },
]

export const router = createBrowserRouter(routes)
