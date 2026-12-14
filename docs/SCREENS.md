# Bản đồ màn hình

> Sinh tự động từ [`src/app/screens.ts`](../src/app/screens.ts) bằng `npm run docs:screens` — sửa file đó rồi chạy lại, đừng sửa tay.

Nguồn: báo cáo Bảng 5.52 "Danh sách màn hình" (mục 5.3.8), endpoint Bảng 5.51 và Phụ lục C, sitemap sáu khu (mục 5.3.2).
Giai đoạn 1 gồm 23 màn; Giai đoạn 2 gồm COMPARE, MH-14, MH-19, MH-20.
Chỗ board thiết kế còn lệch báo cáo: xem [DESIGN-SYNC.md](DESIGN-SYNC.md).

Xem từng màn thiết kế: `npm run design:extract` rồi mở `docs/design/screens/index.html`.

## Mua sắm (công khai)

| Mã | Màn hình | Route | GĐ | Use case (yêu cầu) | Endpoint | Trạng thái cần làm |
|---|---|---|---|---|---|---|
| COMPARE | So sánh sản phẩm | `/compare` | 2 | UC05 (C5) | `GET /products/{id}`<br>`GET /products/{id}/aspects`<br>`Dự kiến: GET /compare?ids=` | Chưa chọn máy nào · Khía cạnh chưa đủ dữ liệu · Máy không còn trong danh mục |
| CONTACT | Liên hệ | `/contact` | 1 |  () | `POST /contact (BE-26, Giai đoạn 2)` | Giai đoạn 2: lỗi theo trường, đã gửi email |
| MH-01 | Trang chủ và danh mục | `/` | 1 | UC01 (C1) | `GET /products`<br>`GET /brands`<br>`GET /recommendations` | Không có kết quả: gợi ý bỏ bớt bộ lọc |
| MH-02 | Chi tiết sản phẩm | `/products/:productId` | 1 | UC02, UC03, UC24 (C2, C3, C8) | `GET /products/{id}`<br>`GET /products/{id}/aspects`<br>`GET /products/{id}/reviews`<br>`POST /cart/items` | Khía cạnh chưa đủ dữ liệu · Sản phẩm mới chưa có đánh giá · Hết hàng |
| MH-03 | Gợi ý theo khía cạnh | `/recommend` | 1 | UC04 (C4) | `GET /aspects`<br>`GET /recommendations` | Chưa chọn khía cạnh · Sản phẩm chưa đủ dữ liệu · Khoảng giá không có sản phẩm |
| MH-04 | Phân tích tức thời | `/analyze` | 1 | UC06 (A2) | `POST /analyze` | Văn bản không hợp lệ · Vượt giới hạn số lượt · Kết quả chưa chắc chắn · Không có khía cạnh · Văn bản bị cắt |
| MH-05 | Đăng ký, đăng nhập | `/login`<br>`/register` | 1 | UC07, UC08 (S1) | `POST /auth/register`<br>`POST /auth/login`<br>`POST /auth/logout`<br>`GET /auth/me` | Lỗi theo trường · Sai thông tin đăng nhập |
| SAVED | Sản phẩm đã lưu | `/saved` | 1 |  () | `GET /products/{id}` | Chưa lưu sản phẩm nào |
| TERMS | Điều khoản sử dụng | `/terms` | 1 |  () |  |  |

## Tài khoản người mua — `buyer`

| Mã | Màn hình | Route | GĐ | Use case (yêu cầu) | Endpoint | Trạng thái cần làm |
|---|---|---|---|---|---|---|
| MH-06 | Giỏ hàng | `/cart` | 1 | UC24 (C8) | `GET /cart`<br>`PATCH /cart/items/{product_id}`<br>`DELETE /cart/items/{product_id}` | Giỏ rỗng · Dòng hết hàng hoặc ngừng bán, khóa nút Đặt hàng |
| MH-07 | Đặt hàng | `/checkout` | 1 | UC25 (C9) | `POST /orders (tiêu đề Idempotency-Key)` | Lỗi theo trường · Hết hàng lúc đặt |
| MH-08 | Thanh toán trực tuyến | `/payment/:paymentId` | 1 | UC26 (C10) | `GET /mock-pay/{payment_id}`<br>`POST /mock-pay/{payment_id}` | Đơn đã thanh toán |
| MH-09 | Kết quả đặt hàng | `/checkout/result/:orderId` | 1 | UC25, UC26 (C9, C10) | `GET /me/orders/{id}` | Thanh toán thất bại, đơn đã hủy |
| MH-10 | Đơn hàng của tôi | `/account/orders`<br>`/account/orders/:orderId` | 1 | UC27 (C11) | `GET /me/orders`<br>`GET /me/orders/{id}`<br>`POST /me/orders/{id}/cancel` | Đơn không còn hủy được · Đơn đã hủy kèm lý do · Dòng đã đánh giá |
| MH-11 | Viết đánh giá | `/account/order-items/:orderItemId/review` | 1 | UC10 (C6, A1) | `POST /order-items/{id}/review`<br>`PUT /reviews/{id}/aspect-feedback` | Không nhận ra khía cạnh nào · Hoàn tất |
| MH-14 | Gửi yêu cầu hỗ trợ | `/support` | 2 | UC11 (C7) | `POST /support-tickets`<br>`GET /me/support-tickets` | Đã gửi: mã yêu cầu và thông báo đã gửi xác nhận |

## Bán hàng — `sales_staff`

| Mã | Màn hình | Route | GĐ | Use case (yêu cầu) | Endpoint | Trạng thái cần làm |
|---|---|---|---|---|---|---|
| MH-12 | Bán hàng: danh sách đơn | `/sales/orders` | 1 | UC28 (B7) | `GET /admin/orders` | Không có đơn chờ xử lý |
| MH-13 | Bán hàng: chi tiết đơn | `/sales/orders/:orderId` | 1 | UC28 (B7) | `GET /admin/orders/{id}`<br>`PATCH /admin/orders/{id}/status`<br>`PATCH /admin/orders/{id}/payment` | Đơn COD · Đơn vừa được người khác cập nhật |

## Quản lý ngành hàng — `category_manager`

| Mã | Màn hình | Route | GĐ | Use case (yêu cầu) | Endpoint | Trạng thái cần làm |
|---|---|---|---|---|---|---|
| MH-15 | Ngành hàng: tổng quan phản hồi | `/category/overview` | 1 | UC12, UC13 (GĐ2), UC14 (GĐ2) (B1, B4 (GĐ2), S3 (GĐ2)) | `GET /dashboard/aspects`<br>`GĐ2: GET /dashboard/anomalies, GET /dashboard/export` | Ô dưới 8 lượt nhắc · GĐ2: cảnh báo, kết xuất (board thứ hai) |
| MH-16 | Ngành hàng: sản phẩm và tồn kho | `/category/products` | 1 | UC15 (B6, B8) | `GET /admin/products` | Không có sản phẩm khớp bộ lọc |
| MH-17 | Ngành hàng: hồ sơ sản phẩm | `/category/products/:productId/edit`<br>`/category/products/new` | 1 | UC15 (B6, B8) | `GET, POST /admin/products`<br>`PUT /admin/products/{id}`<br>`PATCH /admin/products/{id}/status`<br>`GET, POST /admin/products/{id}/stock-movements` | Thêm sản phẩm mới: nhãn sản phẩm mới, điểm khởi đầu theo mức trung bình |

## Chăm sóc khách hàng — `cs_agent`

| Mã | Màn hình | Route | GĐ | Use case (yêu cầu) | Endpoint | Trạng thái cần làm |
|---|---|---|---|---|---|---|
| MH-18 | CSKH: tra cứu đánh giá | `/cs/reviews`<br>`/category/reviews` | 1 | UC16 (B2) | `GET /reviews/search`<br>`GET /reviews/{id}/order` | Không có kết quả |
| MH-19 | CSKH: hàng đợi sàng lọc | `/cs/moderation` | 2 | UC17 (B3) | `GET, POST /review-queue`<br>`GET /review-queue/{id}`<br>`POST /review-queue/{id}/claim`<br>`POST /review-queue/{id}/release`<br>`POST /review-queue/{id}/resolve` | Hết mục trong nhóm |
| MH-20 | CSKH: xử lý yêu cầu hỗ trợ | `/cs/tickets` | 2 | UC18 (B5) | `GET /support-tickets`<br>`GET, PATCH /support-tickets/{id}`<br>`POST /support-tickets/{id}/replies` | Không có yêu cầu ở trạng thái đang lọc |

## Quản trị hệ thống — `admin`

| Mã | Màn hình | Route | GĐ | Use case (yêu cầu) | Endpoint | Trạng thái cần làm |
|---|---|---|---|---|---|---|
| MH-21 | Hệ thống: tài khoản và phân quyền | `/admin/accounts` | 1 | UC19 (S2) | `GET, POST /admin/users`<br>`PATCH /admin/users/{id}`<br>`GET /admin/audit-logs` | Không thao tác được trên tài khoản của chính mình |
| MH-22 | Hệ thống: mô hình phân tích | `/admin/models` | 1 | UC20 (S2) | `GET /admin/models`<br>`GET /admin/models/{id}`<br>`GET /admin/models/{id}/monitoring`<br>`POST /admin/models/{id}/restore` | Chỉ số ngoài ngưỡng được đánh dấu · Lượt chưa đủ mẫu hoặc chưa có nền · Chỉ số có nhãn bật cờ hai lượt liên tiếp (tình huống mở chu kỳ QT-04) |
| MH-23 | Hệ thống: phân tích lại và phê duyệt | `/admin/runs` | 1 | UC21, UC22, UC23 (S5) | `POST, GET /admin/runs`<br>`GET, PUT /admin/runs/schedule`<br>`GET /admin/runs/{id}/diff`<br>`POST /admin/models/{id}/approve \| reject`<br>`POST /admin/runs/{id}/publish \| reject` | Chờ duyệt mô hình · Đang chạy lại · Chờ duyệt công bố · Đã công bố |

