import { createBrowserRouter, type RouteObject } from 'react-router'
import type { ComponentType } from 'react'
import type { AreaId } from '@/constants/roles'
import { ShopLayout } from '@/layouts/ShopLayout'
import { StaffLayout } from '@/layouts/StaffLayout'
import { ForbiddenPage, NotFoundPage, RouteErrorPage } from '@/pages/StatusPages'
import { RequireArea, RequireAuth } from './guards'

/** Tách code theo trang: mỗi page là một chunk riêng, chỉ tải khi vào. */
const page = (load: () => Promise<{ default: ComponentType }>): Pick<RouteObject, 'lazy'> => ({
  lazy: async () => ({ Component: (await load()).default }),
})

const authed = (load: () => Promise<{ default: ComponentType }>): Pick<RouteObject, 'lazy'> => ({
  lazy: async () => {
    const Page = (await load()).default
    return {
      Component: () => (
        <RequireAuth>
          <Page />
        </RequireAuth>
      ),
    }
  },
})

const staffArea = (
  area: Exclude<AreaId, 'shop'>,
  path: string,
  children: RouteObject[],
): RouteObject => ({
  path,
  element: (
    <RequireArea area={area}>
      <StaffLayout area={area} />
    </RequireArea>
  ),
  children,
})

/**
 * Sơ đồ đường dẫn — khớp sitemap theo vai trò (báo cáo Hình 5.14) và src/app/screens.ts.
 * GĐ1: khu mua sắm công khai + đăng ký/đăng nhập. Còn lại là GĐ2.
 */
export const routes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      // ───────── Khu mua sắm (ShopLayout) ─────────
      {
        element: <ShopLayout />,
        children: [
          { index: true, ...page(() => import('@/pages/shop/HomePage')) }, // MH-01
          { path: 'products/:productId', ...page(() => import('@/pages/shop/ProductDetailPage')) }, // MH-02
          { path: 'recommend', ...page(() => import('@/pages/shop/RecommendPage')) }, // MH-03
          { path: 'analyze', ...page(() => import('@/pages/shop/AnalyzePage')) }, // MH-04
          { path: 'login', ...page(() => import('@/pages/shop/AuthPage')) }, // MH-05
          { path: 'register', ...page(() => import('@/pages/shop/AuthPage')) }, // MH-05
          // Giỏ hàng cho phép khách vãng lai (UC24); đặt hàng trở đi cần đăng nhập.
          { path: 'cart', ...page(() => import('@/pages/shop/CartPage')) }, // MH-06
          { path: 'checkout', ...authed(() => import('@/pages/shop/CheckoutPage')) }, // MH-07
          { path: 'payment/:orderCode', ...authed(() => import('@/pages/shop/PaymentSimPage')) }, // MH-08
          {
            path: 'checkout/result/:orderCode',
            ...authed(() => import('@/pages/shop/OrderResultPage')),
          }, // MH-09
          { path: 'account/orders', ...authed(() => import('@/pages/shop/MyOrdersPage')) }, // MH-10
          {
            path: 'account/orders/:orderCode/review/:itemId',
            ...authed(() => import('@/pages/shop/WriteReviewPage')),
          }, // MH-11
          { path: 'support', ...authed(() => import('@/pages/shop/SupportPage')) }, // MH-14
          { path: '403', element: <ForbiddenPage /> },
          ...(import.meta.env.DEV
            ? [{ path: 'dev/screens', ...page(() => import('@/pages/DevScreensPage')) }]
            : []),
          { path: '*', element: <NotFoundPage /> },
        ],
      },

      // ───────── Khu quản trị (StaffLayout) ─────────
      staffArea('sales', 'sales', [
        { path: 'orders', ...page(() => import('@/pages/sales/OrdersPage')) }, // MH-12
        { path: 'orders/:orderCode', ...page(() => import('@/pages/sales/OrderDetailPage')) }, // MH-13
      ]),
      staffArea('category', 'category', [
        { path: 'overview', ...page(() => import('@/pages/category/FeedbackOverviewPage')) }, // MH-15
        { path: 'products', ...page(() => import('@/pages/category/ProductsPage')) }, // MH-16
        { path: 'products/new', ...page(() => import('@/pages/category/ProductEditorPage')) }, // MH-17
        {
          path: 'products/:productId/edit',
          ...page(() => import('@/pages/category/ProductEditorPage')),
        }, // MH-17
        { path: 'reviews', ...page(() => import('@/pages/cs/ReviewSearchPage')) }, // MH-18
      ]),
      staffArea('cs', 'cs', [
        { path: 'reviews', ...page(() => import('@/pages/cs/ReviewSearchPage')) }, // MH-18
        { path: 'moderation', ...page(() => import('@/pages/cs/ModerationQueuePage')) }, // MH-19
        { path: 'tickets', ...page(() => import('@/pages/cs/TicketsPage')) }, // MH-20
      ]),
      staffArea('admin', 'admin', [
        { path: 'accounts', ...page(() => import('@/pages/admin/AccountsPage')) }, // MH-21
        { path: 'models', ...page(() => import('@/pages/admin/ModelsPage')) }, // MH-22
        { path: 'runs', ...page(() => import('@/pages/admin/AnalysisRunsPage')) }, // MH-23
      ]),
    ],
  },
]

export const router = createBrowserRouter(routes)
