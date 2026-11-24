# Bản đồ màn hình

Nguồn: board thiết kế `docs/design/aspectra-ui-board.html` (bản chỉnh 24/11) và báo cáo đồ án (use case Bảng 5.19, endpoint Bảng 5.42).
Dữ liệu chạy trong code nằm ở [`src/app/screens.ts`](../src/app/screens.ts). Khi đổi route, use case hay trạng thái thì sửa file đó trước, rồi sửa bảng này.

Xem từng màn thiết kế: chạy `npm run design:extract`, sau đó mở `docs/design/screens/index.html`. Thư mục `source/` chứa mã nguồn đọc được của từng màn (CSS, markup, dữ liệu mẫu).

## Giai đoạn 1: làm trước

| Mã | Màn hình | Route | Use case | Endpoint (`/api/v1`) | Trạng thái thiết kế cần làm |
|---|---|---|---|---|---|
| MH-05 | Đăng ký, đăng nhập | `/login`, `/register` | UC07, UC08 (S1) | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Đăng nhập · Đăng ký · Lỗi theo trường khi đăng ký · Sai thông tin đăng nhập |
| MH-01 | Trang chủ và danh mục | `/` | UC01 (C1) | `GET /products`, `GET /brands` | Có kết quả · Không có kết quả |
| MH-02 | Chi tiết sản phẩm | `/products/:productId` | UC02, UC03 (C2, C3) | `GET /products/{id}`, `…/aspects`, `…/reviews` | Còn hàng · Hết hàng · Sản phẩm mới · Bộ lọc không có đánh giá |
| MH-03 | Gợi ý theo khía cạnh | `/recommend` | UC04 (C4) | `GET /aspects`, `GET /recommendations` | Có gợi ý · Chưa chọn khía cạnh · Khoảng giá không có sản phẩm |
| MH-04 | Phân tích tức thời | `/analyze` | UC06 (A2) | `POST /analyze` | Có kết quả · Văn bản không hợp lệ · Vượt giới hạn số lượt · Không có khía cạnh · Văn bản quá dài |

Thứ tự đề xuất: MH-05 trước vì các màn sau cần đăng nhập để test, rồi MH-01 → MH-02 → MH-03 (tính năng lõi) → MH-04.

## Giai đoạn 2

| Mã | Màn hình | Route | Khu | Use case | Trạng thái thiết kế |
|---|---|---|---|---|---|
| MH-06 | Giỏ hàng | `/cart` | Mua sắm | UC24 (C8) | Có sản phẩm · Có dòng hết hàng · Giỏ trống |
| MH-07 | Đặt hàng | `/checkout` | Mua sắm (cần đăng nhập) | UC25 (C9) | Bình thường · Lỗi theo trường · Hết hàng lúc đặt |
| MH-08 | Thanh toán giả lập | `/payment/:orderCode` | Mua sắm (cần đăng nhập) | UC25 (C9) | Chờ thanh toán · Đơn đã thanh toán |
| MH-09 | Kết quả đặt hàng | `/checkout/result/:orderCode` | Mua sắm (cần đăng nhập) | UC25 (C9) | Thành công · Thanh toán thất bại |
| MH-10 | Đơn hàng của tôi | `/account/orders` | Mua sắm (cần đăng nhập) | UC26 (C10) | Bình thường · Hủy bị từ chối |
| MH-11 | Viết đánh giá | `/account/orders/:orderCode/review/:itemId` | Mua sắm (cần đăng nhập) | UC10 (C6) | Đang viết · Xác nhận khía cạnh · Không nhận ra khía cạnh · Hoàn tất |
| MH-14 | Gửi yêu cầu hỗ trợ | `/support` | Mua sắm (cần đăng nhập) | UC11 (C7) | Đang soạn · Đã gửi |
| MH-12 | Bán hàng: danh sách đơn | `/sales/orders` | Bán hàng | UC27 (B7) | Có đơn chờ xử lý · Không có đơn chờ xử lý |
| MH-13 | Bán hàng: chi tiết đơn | `/sales/orders/:orderCode` | Bán hàng | UC27 (B7) | Đơn thanh toán trực tuyến · Đơn COD · Đơn vừa được người khác cập nhật |
| MH-15 | Tổng quan phản hồi | `/category/overview` | Ngành hàng | UC12, UC13, UC14 (B1, B4, S3) | Bình thường · Có cảnh báo và kết xuất (vẽ ở board thứ 2) |
| MH-16 | Sản phẩm và tồn kho | `/category/products` | Ngành hàng | UC15 (B6) | — |
| MH-17 | Hồ sơ sản phẩm | `/category/products/new`, `/category/products/:productId/edit` | Ngành hàng | UC15 (B6) | Sửa sản phẩm · Thêm sản phẩm mới |
| MH-18 | Tra cứu đánh giá | `/cs/reviews`, `/category/reviews` | CSKH, Ngành hàng | UC16 (B2) | — |
| MH-19 | Hàng đợi sàng lọc | `/cs/moderation` | CSKH | UC17 (B3) | — |
| MH-20 | Xử lý yêu cầu hỗ trợ | `/cs/tickets` | CSKH | UC18, UC28 (B5, B8) | — |
| MH-21 | Tài khoản và phân quyền | `/admin/accounts` | Quản trị | UC19 (S2) | Danh sách · Đang tạo tài khoản |
| MH-22 | Mô hình phân tích | `/admin/models` | Quản trị | UC20 (S2) | — |
| MH-23 | Phân tích lại và phê duyệt | `/admin/runs` | Quản trị | UC21, UC22, UC23 (S5) | Chờ duyệt mô hình · Đang chạy lại · Chờ duyệt công bố · Đã công bố |

Endpoint Giai đoạn 2 chưa có trong bản báo cáo hiện tại (Phụ lục C còn trống).

## Vai trò và khu

Lấy từ ma trận RACI (Bảng 5.17), cấu hình ở [`src/constants/roles.ts`](../src/constants/roles.ts).

| Vai trò (`user_role`) | Trang đích sau khi đăng nhập | Được vào khu |
|---|---|---|
| `buyer` (người mua) | `/` | Mua sắm |
| `category_manager` (quản lý ngành hàng) | `/category/overview` | Mua sắm, Ngành hàng |
| `cs_agent` (chăm sóc khách hàng) | `/cs/reviews` | Mua sắm, CSKH, Bán hàng* |
| `admin` (quản trị hệ thống) | `/admin/accounts` | Mua sắm, Quản trị |

\* Thiết kế MH-12/13 ghi vai trò "Nhân viên bán hàng", nhưng báo cáo không có vai trò này và giao xử lý đơn (B7) cho CSKH. Tạm thời để CSKH vào khu Bán hàng (xem mục "Cần chốt" trong README).
