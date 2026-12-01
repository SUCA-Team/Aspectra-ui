# Đối chiếu Frontend và Backend

Huy (Frontend) gửi Duy (Backend), 01/12/2026.

| Bên | Bản đã đọc |
|---|---|
| Backend | `Aspectra-core` commit `29676c8` |
| Tài liệu | `Aspectra-context` commit `ac16b84`, báo cáo v4.10.9 |
| Frontend | `Aspectra-ui` commit `7e65aa4` |

Đối chiếu bằng cách đọc router, schema, service, migration và báo cáo. Hai bên **chưa chạy thật với nhau**.

Mức độ: **Chặn** là chưa có thì nối vào sẽ sai hoặc không chạy được; **Nên có** là chạy được nhưng thiếu dữ liệu trên màn hình; **Nhỏ** là làm lúc nào cũng được.

## 1. Tóm tắt

- **Frontend đã dựng 21/23 màn** (20 màn GĐ1 và MH-19), thêm ba trang Liên hệ, Đã lưu, So sánh, tất cả trên dữ liệu giả lập. `TIEN_DO.md` đang ghi "0/20, chưa dựng khung", nhờ Duy sửa.
- **Hai bên đang theo hai bản báo cáo khác nhau.** Frontend làm theo bản PDF in lúc 22:30 ngày 24/11, trong đó có 27 chỗ bổ sung (BS-01 → BS-27). v4.10.9 không có phần lớn các chỗ này. Đây là gốc của đa số điểm lệch bên dưới.
- Frontend gọi 61 điểm cuối:

| | Số lượng |
|---|---|
| Backend đã có | 32 (12 khớp cấu trúc, 20 lệch tên hoặc cấu trúc) |
| Backend chưa làm, có trong v4.10.9 | 19 |
| Chưa làm, cũng chưa có trong v4.10.9 | 10 |

- Phần lệch **tên trường** thì Frontend tự sửa (mục 5). Backend cần lo phần **thiếu dữ liệu** (mục 3), các điểm cuối chưa làm (mục 4) và chốt mục 2.
- Hai chỗ nguy hiểm nhất: **Mua ngay sẽ đặt cả giỏ hàng mà không báo lỗi** (BE-01), và **bảng `products` thiếu cột cho UC15** (BE-14).

## 2. Cần chốt

| # | Vấn đề | Frontend đang làm | Backend, v4.10.9 | Frontend đề xuất |
|---|---|---|---|---|
| Q1 | Bản báo cáo nào là gốc | Bản 22:30 ngày 24/11 | v4.10.9 | Lấy v4.10.9 làm gốc. Các bổ sung còn cần nằm ở mục 3, 4, 7; Duy đưa vào bản kế tiếp |
| Q2 | Danh mục sản phẩm | 23 máy thật, 5 hãng | 30 máy: 8 thật, 22 hư cấu (6 hãng hư cấu) | Theo Backend. Frontend bỏ danh mục cũ, giữ ảnh thật cho 7/8 máy Nhóm A, máy hư cấu dùng hình minh họa |
| Q3 | Hoàn tiền | Có trạng thái `refunded`, nút "Đánh dấu đã hoàn tiền" ở MH-13, `PATCH /admin/orders/{id}/payment` | Dừng ở `refund_pending` (Bảng 8.1 ghi là hạn chế) | Thêm `refunded` và các cột `refunded_at`, `refunded_by`, `refund_note` vào `payments`. Nếu không, Frontend bỏ nút, đơn "cần hoàn tiền" nằm lại ở thẻ đếm MH-12 mãi |
| Q4 | MH-08 | Nhãn "Môi trường giả lập"; nút "Thanh toán thành công", "Thanh toán thất bại"; chân trang có dòng nhắc giả lập | Không ghi "giả lập"; nút "Xác nhận đã thanh toán", "Hủy giao dịch" | Theo v4.10.9, chỉ giữ ghi chú ở trang Điều khoản |
| Q5 | Điều kiện tái huấn luyện, ngưỡng theo dõi | 400 nhãn đã hiệu chỉnh, PSI 0,2, P95 500 ms, nhãn dưới τ 10–20% | 780 đánh giá có phần sửa, PSI 0,25, P95 150 ms, 17,73–27,73% | Theo v4.10.9 |
| Q6 | "Chưa đủ dữ liệu" ở gợi ý | Khi **mọi** khía cạnh đã chọn dưới 8 lượt | Khi **ít nhất một** khía cạnh dưới 8 lượt (`recommendation.py:93`) | Cần chốt. Theo cách của Backend, chọn kèm Lưu trữ thì phần lớn máy bị đưa sang nhóm chưa đủ dữ liệu |
| Q7 | Giao diện | Theme Sao vàng (giảng viên góp ý giao diện nhạt), Be Vietnam Pro | Bảng D.1: `#1D4ED8`, Raleway | Cập nhật 5.3.8, D.1 theo code (BS-39) |
| Q8 | Phần GĐ2 Frontend đã dựng: so sánh (UC05), hàng đợi sàng lọc (UC17), phản hồi dịch vụ | Đang bật trên dữ liệu giả lập | Chưa làm | So sánh giữ lại, vì chỉ dùng API đã có. Hai phần kia Frontend tắt cờ khi nối, tới khi Backend làm |

## 3. Phần Backend đã code, cần sửa hoặc thêm

### Chặn

| Mã | Chỗ | Hiện tại | Cần |
|---|---|---|---|
| BE-01 | `POST /orders` (`schemas/orders.py`, `CheckoutIn`) | Frontend gửi `items` khi bấm Mua ngay hoặc Đặt lại đơn. Pydantic bỏ qua trường lạ, nên **đơn thành cả giỏ hàng rồi xóa giỏ**, hoặc báo `CART_EMPTY` nếu giỏ trống | Nhận `items: [{product_id, quantity}]` tùy chọn: có thì chỉ đặt các dòng đó và không đụng giỏ; không có thì như cũ (chi tiết ở BS-45). Trong lúc chờ, đặt `extra="forbid"` cho `CheckoutIn` để lỗi ra 422 thay vì tạo đơn sai; Frontend tạm ẩn nút Mua ngay |
| BE-02 | `redirect_url` (`core/config.py:34`) | `/thanh-toan/{id}`; Frontend không có đường dẫn này. `docker-compose.yml` cũng chưa truyền `MOCK_PAY_PAGE_PREFIX` | Đổi mặc định thành `/payment`, cùng kiểu tiếng Anh với các đường dẫn khác của Frontend (`/cart`, `/checkout`) |
| BE-03 | `ProductCard` (`GET /products`, dùng lại ở gợi ý) | Thiếu `stock`, `is_new`, `brand_id` | Thêm ba trường. `stock` để hiện "Tạm hết hàng" ở danh sách; `is_new` đúng khi chưa khía cạnh nào đủ 8 lượt nhắc |

### Nên có

| Mã | Chỗ | Hiện tại | Cần |
|---|---|---|---|
| BE-04 | `GET /products` | Không có khía cạnh nổi bật, trong khi Bảng 5.57 (MH-01) yêu cầu thẻ có "khía cạnh được khen nhiều" | `top_praise`, `top_complaint`: `{aspect_code, ratio, n_total}` hoặc null; chỉ xét khía cạnh đủ 8 lượt, bỏ Đánh giá chung (BS-38) |
| BE-05 | `GET /products/{id}` | Chỉ một `image_url`, không có mô tả | `images: string[]`, `description`. Đi cùng BE-14 |
| BE-06 | `GET /products/{id}/reviews` | Không có nguồn đánh giá | `source` (`visfd`, `user`) để gắn nhãn "Đã mua hàng" |
| BE-07 | `GET /me/orders/{id}` | Dòng đơn không có ảnh; lịch sử không có người thực hiện, trong khi QT-06 và UC28 ghi "kèm người thực hiện" | Dòng đơn thêm `image_url`, `review_id`; mỗi dòng lịch sử thêm `actor_name` (với người mua chỉ cần "Cửa hàng" hoặc "Bạn") |
| BE-08 | `GET /me/orders` | `item_count` là **tổng số lượng** (`orders.py:279`), không có tên sản phẩm | Thêm `first_item_name` và `line_count`; MH-10 hiện "Vexo V20 và 1 sản phẩm khác" |
| BE-09 | Giới hạn `/analyze` (`analyze.py:36`) | Tính theo `request.client.host`. Khi đi qua nginx hoặc proxy của Vite, mọi khách vãng lai có cùng một địa chỉ, nên **cả hệ thống dùng chung 10 lượt mỗi phút** | Chạy uvicorn với `--forwarded-allow-ips` để tin `X-Forwarded-For`. nginx của Frontend đã gửi header này |
| BE-10 | Câu giải thích gợi ý (`recommendation.py:94`) | Máy nào đủ dữ liệu cũng ghi "Được xếp cao vì", kể cả hạng cuối. Với Đánh giá chung, câu thành "khen đánh giá chung" | Chỉ các hạng đầu ghi "Được xếp cao vì", còn lại "Xếp hạng như vậy vì"; Đánh giá chung ghi "khen chung" (BS-37) |
| BE-11 | Thứ tự khi bằng điểm (`recommendation.py:109`) | Theo id | Nhiều lượt nhắc hơn đứng trước; MH-03 đang giải thích quy tắc này cho người mua |
| BE-12 | `GET /admin/users` | Không có `last_login_at`; không nhận `sort_by`, `order` nên bấm tiêu đề cột không có tác dụng | Thêm `last_login_at` (lấy từ `auth_sessions`) và sắp xếp theo cột (BS-42) |
| BE-28 | Repo `Aspectra-core` | Chưa có `.gitattributes`. Clone trên Windows thì `backend/docker-entrypoint.sh` thành CRLF, container không chạy được `#!/bin/sh` | Thêm `.gitattributes` với `*.sh text eol=lf` |
| BE-13 | `RunOut` | Không phân biệt lượt theo lịch với lượt bấm tay, vì lượt theo lịch ghi `triggered_by = set_by` | Thêm `scheduled: bool` và `model_name` |

### Nhỏ

- Giá trị trong `fields` là tiếng Anh (`"requested 2, available 0"`, `"Field required"`, `"at least one aspect"`), trong khi giao diện hiện chúng dưới ô nhập. Nên đổi sang tiếng Việt, hoặc trả dạng số (`available: 0`).
- `EMAIL_EXISTS` nên kèm `fields.email` để báo lỗi ngay tại ô.
- `q` của `GET /products` chưa thoát `%` và `_` (`repositories/catalog.py:94`): tìm "%" ra mọi sản phẩm.
- `docker-compose.yml` chưa có service frontend (NF-05). `Aspectra-ui` đã có `Dockerfile` và nginx, biến `API_UPSTREAM=http://backend:8000`.
- `README.md` của `Aspectra-core` còn trỏ `docs/context/`, nay ở repo `Aspectra-context`.

## 4. Điểm cuối chưa làm: Frontend đang cần gì

Kiểu dữ liệu đầy đủ ở `src/api/types.ts`. Cách xử lý từng tình huống ở `src/mocks/routes/`; ca kiểm thử ở `src/api/api.*.test.ts`. Backend không phải dùng đúng tên trường, chỉ cần đủ dữ liệu.

### Cần đổi lược đồ trước

| Mã | Mức | Vấn đề | Đề xuất |
|---|---|---|---|
| BE-14 | Chặn | UC15 và Bảng C.1 có mã sản phẩm (409 `SKU_EXISTS`), mô tả, nhiều ảnh, nhưng bảng `products` **không có** `sku`, `description`, `images` | Migration 0004: `sku varchar UNIQUE`, `description text`, `images jsonb DEFAULT '[]'` |
| BE-15 | Chặn | UC20 hiện F1 từng khía cạnh, ECE, số ngày từ lần huấn luyện trước, nhưng `model_versions` chỉ có `f1_aspect`, `f1_sentiment` và không có thời điểm tạo | Thêm `created_at` và `metrics jsonb` (`per_aspect_f1`, `ece`, `bootstrap`). Cột này cũng là **chỗ lưu bootstrap** mà UC22 đang chờ |

### Từng nhóm

| Mã | Mức | Điểm cuối | Cần thêm so với v4.10.9 |
|---|---|---|---|
| BE-16 | Chặn | UC28: `GET /admin/orders`, `/{id}`, `PATCH /{id}/status` | Danh sách: `sort` (`waiting_longest`, `newest`), `counts` theo trạng thái và số đơn cần hoàn tiền, `customer_name`. MH-12 trong Bảng 5.57 yêu cầu cả ba, Bảng 5.56 chưa có. Chi tiết: như `GET /me/orders/{id}`, kèm người thực hiện. Đơn chờ thanh toán không nằm trong danh sách. Sắp xếp theo cột: BS-42 |
| BE-17 | Chặn | UC10: `POST /order-items/{id}/review`, `PUT /reviews/{id}/aspect-feedback` | `POST` trả `review` (như danh sách đánh giá) và `analysis` (như `/analyze`). **Nhớ đặt `posted_at` là ngày viết**: danh sách xếp theo `posted_at` và đẩy giá trị trống xuống cuối, nên để trống thì đánh giá mới nằm cuối cùng. `PUT` trả từng khía cạnh kèm cực và độ tin cậy của mô hình, cờ khác mô hình |
| BE-18 | Chặn | UC15: `/admin/products` | `GET` danh sách: `q`, `brand_id`, `stock_state` (`low`: 1–5, `out`: 0), `status`, phân trang. Thêm `GET /admin/products/{id}`. `quantity` khi kiểm kê là **số đếm thực tế**, máy chủ tự tính chênh lệch. Lịch sử tồn kho: lý do, số có dấu, ghi chú, người thực hiện, mã đơn, thời điểm |
| BE-19 | Nên có | UC16: `GET /reviews/search` | Mỗi đánh giá: sản phẩm, nguồn, `has_order`, **mọi nhãn kể cả dưới τ** kèm độ tin cậy; phân trang |
| BE-20 | Nên có | UC16: `GET /reviews/{id}/order` (chưa có trong báo cáo) | UC16 bước 4 cho mở đơn liên quan, nhưng CSKH và quản lý ngành hàng không có quyền ở `/admin/orders`. Trả mã đơn, trạng thái, ngày giao, thanh toán, sản phẩm; không trả thông tin nhận hàng |
| BE-21 | Chặn | UC12: `GET /dashboard/aspects` | Mỗi ô thêm `n_pos`, `n_neg`, `n_neu`; `summary` (số đánh giá, số sản phẩm, tỉ lệ chê chung); trung vị điểm chê từng khía cạnh. UC12 bước 4 cần các số này. `period`: `7d`, `30d`, `90d`, `all`, lọc theo ngày đăng |
| BE-22 | Nên có | UC19: `GET /admin/audit-logs` (chưa có trong báo cáo) | MH-21 có nhật ký thao tác. Trả tên người thực hiện, `action`, loại và **tên** đối tượng, `detail`, thời điểm; mới nhất trước, phân trang |
| BE-23 | Chặn | UC20: `GET /admin/models`, `/{id}` | Phiên bản (chỉ số, T, τ, ngưỡng khác, trạng thái, thời điểm), C từng khía cạnh, số đánh giá có phần người viết sửa và mốc 780 |
| BE-24 | Nên có | UC20: `POST /admin/models/{id}/restore` (chưa có trong báo cáo) | UC20 bước 3 cho khôi phục phiên bản cũ nhưng Bảng C.1 không có điểm cuối |
| BE-25 | Chặn | UC22: `approve`, `reject` | Trả các phiên bản sau khi đổi và lượt chạy vừa tạo |
| BE-26 | Nên có | `POST /contact` (chưa có trong báo cáo) | Trang Liên hệ: `full_name`, `email`, `topic`, `order_code`, `content`; chưa có máy chủ thư thì lưu bảng trước (BS-47) |
| BE-27 | GĐ2 | UC17: `/review-queue` và `target` của danh sách đánh giá | Frontend thêm trạng thái đang xử lý, nhận và trả lại mục, để hai chuyên viên không làm trùng: BS-43, BS-44, `src/api/api.moderation.test.ts` |

Nội dung các mã BS ở [`docs/report/can-bo-sung-bao-cao.md`](../report/can-bo-sung-bao-cao.md).

**Thứ tự nên làm:** BE-01 → BE-03 trước, vì luồng mua hàng nối được ngay. Sau đó UC28 rồi UC10 (cần đơn đã giao), UC15, UC16, UC12, cuối cùng UC20, UC22.

## 5. Frontend tự chỉnh, Backend không phải sửa

Frontend sẽ đọc theo tên của Backend. **Nhờ Backend giữ nguyên các tên này**, có đổi thì báo trước.

| Chỗ | Frontend cũ | Theo Backend |
|---|---|---|
| Lỗi | `{code, message, details}` | `{error: {code, message, fields}}` |
| Vượt giới hạn lượt | `RATE_LIMITED` | `TOO_MANY_REQUESTS` |
| Sản phẩm | `brand: {id, name}` | `brand` là chuỗi |
| Thông số | Nhãn tiếng Việt | Khóa `man_hinh`, `ram_gb`…, Frontend dịch sang nhãn |
| `/aspects` | `name`, `display_order` | `name_vi`, `sort_order` |
| `/products/{id}/aspects` | Mảng, `aspect` | `{run_id, aspects: [{code, …}]}` |
| Đánh giá | `created_at`, `aspects` | `posted_at`, `labels[].aspect_code` |
| Gợi ý | `{items}`, `insufficient_data`, `aspect_scores`, `n_pos` | Mảng, `enough_data`, `aspects`, `positive_rate` |
| `/analyze` | `aspect`, `other_review` | `aspect_code`, `is_others` |
| Giỏ hàng | `line.product` | Dòng phẳng |
| Chi tiết đơn | `shipping`, `review_id` | Trường phẳng, `reviewed` |
| `GET /mock-pay` | `status`, `transfer_content` | `payment_status`, `qr_content` |
| Lượt chạy | Mảng, `model_id`, `progress` | Phân trang, `model_version_id`, `processed`/`total` |
| Lịch chạy | `time`, hằng ngày | `run_time`, `interval_days` |
| Báo cáo khác biệt | `polarity_flip_ratio`, `sample_check_required` | `flip_rate`, `flip_threshold` |

Frontend cũng sẽ làm theo v4.10.9 các phần còn thiếu: biểu đồ chỉ số theo dõi ở MH-22, chu kỳ lịch chạy ở MH-23, thông báo cho `PUBLISH_PENDING`, `NO_ACTIVE_MODEL`, `ROLE_NOT_ALLOWED`, `CHECKOUT_RETRY`, kết quả bootstrap ở điểm duyệt 1.

## 6. Frontend còn nợ

| Việc | Trạng thái |
|---|---|
| Đổi tên sản phẩm theo tin ngày 29/11 (Oppo A9 2020 → Vexo V20, Galaxy A31 → Tano Pro 8, bỏ Oppo, giá Nhóm A) | Chưa làm; gộp vào Q2 |
| Ảnh sản phẩm | Có ảnh A50, A51, A70, A71, Joy 3, Note 9S, iPhone 7 Plus; thiếu A50s; 22 máy hư cấu dùng hình minh họa. Ảnh nằm ở Frontend, đường dẫn `/products/<slug>-1.webp`, Duy có thể điền vào `image_url` |
| Phí giao 30.000 đ | Frontend cũng đang dùng 30.000 đ |

## 7. Chỗ v4.10.9 tự mâu thuẫn

Thấy khi đối chiếu, gom lại để Duy sửa một lần.

| Chỗ | Mâu thuẫn |
|---|---|
| Bảng 5.57 (MH-01) và Bảng 5.56 | Thẻ có "khía cạnh được khen nhiều", `GET /products` không trả |
| Bảng 5.57 (MH-12) và Bảng 5.56 | Thẻ đếm, sắp theo thời gian chờ; `GET /admin/orders` không có |
| UC15, Bảng C.1 và lược đồ | `sku`, mô tả, nhiều ảnh; bảng `products` không có cột |
| UC20 và lược đồ, Bảng C.1 | F1 từng khía cạnh, ECE, số ngày từ lần huấn luyện trước không có chỗ lưu; khôi phục phiên bản không có điểm cuối |
| UC16 | Mở đơn liên quan nhưng không có điểm cuối và quyền tương ứng |
| Bảng 5.57 (MH-21) và Bảng C.1 | Có nhật ký thao tác, không có điểm cuối đọc |
| UC12 bước 4 và Bảng C.1 | Cần phân bố và trung vị, phản hồi không có |
| Bảng 5.6, 5.7, 5.8 và `feedback_target` | Một bình luận nhận nhiều đối tượng và hiện ở cả hai mục, nhưng cột chỉ lưu một giá trị và UC-A3 luồng 2b chỉ chọn một |
| Bảng C.1, dòng UC19, UC21, UC23 | Lệch cột: tham số nằm ở cột Quyền, phản hồi nằm ở cột Tham số |

## 8. Frontend có thêm, không cần Backend

Sản phẩm đã lưu, so sánh tối đa ba máy, gợi ý khi gõ ô tìm kiếm, ngăn xem nhanh khía cạnh khi dừng chuột, trích câu đánh giá ở biểu đồ khía cạnh, banner theo nhu cầu, bảng xếp hạng và kệ theo túi tiền ở trang chủ. Tất cả dùng các điểm cuối đã có. Riêng ngăn xem nhanh gọi `GET /products/{id}/aspects` mỗi khi dừng chuột 1 giây trên một thẻ.
