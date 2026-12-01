/**
 * Mock API Giai đoạn 1 theo đặc tả báo cáo (Bảng 5.51 và Phụ lục C — đường dẫn, tham số, mã lỗi,
 * phân quyền), để frontend dev song song khi backend chưa xong. Logic chỉ mô phỏng hình dạng dữ
 * liệu và quy tắc nghiệp vụ, KHÔNG phải công thức / mô hình thật — đừng dùng để kiểm chứng số liệu.
 *
 * Trạng thái nằm trong src/mocks/db.ts (resetMockDb để làm lại từ đầu).
 */
import { adminHandlers } from './routes/admin'
import { authHandlers } from './routes/auth'
import { catalogHandlers } from './routes/catalog'
import { contactHandlers } from './routes/contact'
import { moderationHandlers } from './routes/moderation'
import { salesHandlers } from './routes/sales'
import { shopHandlers } from './routes/shop'

export const handlers = [
  ...catalogHandlers,
  ...authHandlers,
  ...shopHandlers,
  ...salesHandlers,
  ...moderationHandlers,
  ...contactHandlers,
  ...adminHandlers,
]
