# Những chỗ báo cáo cần bổ sung

Rà soát bản báo cáo cập nhật ngày 24/11 (`bao-cao-do-an-chuyen-nganh.pdf`) khi dựng frontend và nối API.
Các mục sắp theo thứ tự trong báo cáo. Mỗi mục ghi bốn ý: nằm ở đâu, thiếu gì, đề xuất nội dung để bổ sung, và frontend đang tạm làm gì trong lúc chờ.

Mức độ:

- **[Chặn]**: thiếu thì không nối API thật được cho màn đó.
- **[Nên có]**: làm được nhưng phải tự đoán.
- **[Nhỏ]**: chỉ cần ghi cho rõ.

Phần cuối (mục F) liệt kê các chỗ báo cáo tự đánh dấu `[CẦN BỔ SUNG]`, để tiện theo dõi.

## Tổng hợp

| Mã | Vị trí trong báo cáo | Nội dung | Mức |
|---|---|---|---|
| BS-01 | 5.3.7, Bảng 5.51 | `POST /orders` không trả `id` | Chặn |
| BS-02 | 5.3.7, Bảng 5.51 | `redirect_url` trỏ tới đâu | Nên có |
| BS-03 | 5.3.7, Bảng 5.51 | `GET /me/orders/{id}` thiếu trạng thái, thanh toán, tiền | Chặn |
| BS-04 | 5.3.7, Bảng 5.51 | `GET /mock-pay/{payment_id}` thiếu trường MH-08 cần | Chặn |
| BS-05 | 5.3.7, Bảng 5.51 | Sản phẩm thiếu `stock`, khía cạnh được khen nhiều, cờ sản phẩm mới; `brand` chưa rõ cấu trúc | Chặn |
| BS-06 | 5.3.7, Bảng 5.51 | `GET /aspects` thiếu thứ tự hiển thị | Nhỏ |
| BS-07 | 5.3.7, Bảng 5.51 | `GET /recommendations` thiếu điểm từng khía cạnh | Nên có |
| BS-08 | 5.3.7, Bảng 5.51 | Thứ tự sắp xếp đánh giá trên trang sản phẩm | Nhỏ |
| BS-09 | 5.3.7 | Kích thước trang mặc định | Nhỏ |
| BS-10 | 5.3.7 | Chưa có danh mục mã lỗi; nhiều lỗi chưa đặt tên mã | Nên có |
| BS-11 | 5.3.7, Bảng 5.51 | `reason` khi người mua hủy đơn có bắt buộc không | Nhỏ |
| BS-12 | Phụ lục C, Bảng C.1 | `GET /admin/orders` thiếu số đếm và tham số sắp xếp | Chặn |
| BS-13 | Phụ lục C, Bảng C.1 | Sản phẩm quản trị: thiếu tham số lọc, thiếu `GET /admin/products/{id}`, chưa định nghĩa "sắp hết" | Chặn |
| BS-14 | Phụ lục C, Bảng C.1 | Ý nghĩa `quantity` khi điều chỉnh tồn kho | Nên có |
| BS-15 | Phụ lục C, Bảng C.1 | Bảng điều khiển thiếu thẻ chỉ số, chi tiết ô, định dạng `period` | Chặn |
| BS-16 | Phụ lục C, Bảng C.1 | Không có endpoint nhật ký thao tác (MH-21) | Chặn |
| BS-17 | Phụ lục B (UC19), C.1, 5.3.2 | Lời mời đặt mật khẩu: không có endpoint lẫn màn hình | Chặn |
| BS-18 | Phụ lục B (UC21), C.1 | Không có endpoint đặt lịch chạy định kỳ | Chặn |
| BS-19 | Phụ lục B (UC20), C.1 | Không có endpoint khôi phục phiên bản mô hình cũ | Nên có |
| BS-20 | Phụ lục C, Bảng C.1 | Tiến độ lượt chạy, cấu trúc báo cáo khác biệt | Nên có |
| BS-21 | 5.1.1 (QT-04, Bảng 5.14), Phụ lục C | Mất điều kiện bắt đầu chu kỳ cập nhật; MH-22 lấy C và tiến độ dữ liệu từ đâu | Nên có |
| BS-22 | Phụ lục B (UC16), C.1 | CSKH không có quyền "mở đơn liên quan" | Nên có |
| BS-23 | 5.3.5, Bảng 5.44; QT-06 | Không có trạng thái "đã hoàn tiền" | Nên có |
| BS-24 | Phụ lục B (UC12) và Bảng 5.52 | Mâu thuẫn: hàng rào IQR thuộc GĐ1 hay GĐ2 | Nên có |
| BS-25 | UC01 và Bảng 5.52 | Mâu thuẫn: thẻ sản phẩm có "khía cạnh được khen nhiều" hay không | Nhỏ |
| BS-26 | 5.3.2, 5.3.8, Bảng 5.52 | Thiếu trang Điều khoản sử dụng và trang đặt mật khẩu | Nên có |
| BS-27 | Phụ lục D | Ảnh chụp từ nguyên mẫu hiện tại sẽ mâu thuẫn với chính báo cáo | Nên có |

---

## A. Mục 5.3.7: Bảng 5.51 (khu mua sắm, mua bán và đánh giá)

### BS-01: `POST /orders` không trả `id` [Chặn]
- **Thiếu:** phản hồi 201 chỉ có `code, status, total, redirect_url`. Nhưng `GET /me/orders/{id}` và `POST /me/orders/{id}/cancel` đều dùng `id`. Vì vậy sau khi đặt COD, frontend không mở được MH-09 (kết quả đặt hàng) và không có liên kết sang MH-10.
- **Đề xuất sửa ô phản hồi:** "201: id, code, status, total; redirect_url nếu mock_online".
- **Frontend đang làm:** đọc thêm trường `id`, mock đã trả trường này.

### BS-02: `redirect_url` trỏ tới đâu [Nên có]
- **Thiếu:** chưa ghi đây là đường dẫn của frontend hay của backend.
- **Đề xuất thêm vào quy ước chung dưới Bảng 5.51:** "redirect_url là đường dẫn tương đối tới trang thanh toán giả lập của giao diện, dạng `/payment/{payment_id}`" (khớp mục 5.3.1: trang giả lập thuộc chính hệ thống).
- **Frontend đang làm:** route MH-08 là `/payment/:paymentId`.

### BS-03: `GET /me/orders/{id}` thiếu trường [Chặn]
- **Thiếu:** phản hồi chỉ ghi "dòng đơn, thông tin nhận hàng, lịch sử trạng thái, quyền viết đánh giá từng dòng". Trong khi đó:
  - MH-09 cần trạng thái đơn, trạng thái thanh toán và tổng tiền (Bảng 5.52).
  - MH-10 cần tạm tính, phí giao và lý do hủy (trạng thái "Đơn đã hủy kèm lý do").
- **Đề xuất sửa ô phản hồi:** "200: mã đơn, ngày đặt, trạng thái đơn, phương thức và trạng thái thanh toán, dòng đơn (tên, đơn giá lúc mua, số lượng, quyền viết đánh giá), thông tin nhận hàng, tạm tính, phí giao, tổng tiền, lý do hủy, lịch sử trạng thái".

### BS-04: `GET /mock-pay/{payment_id}` thiếu trường cho MH-08 [Chặn]
- **Thiếu:** phản hồi chỉ có "mã đơn, số tiền". Bảng 5.52 lại yêu cầu MH-08 có "nội dung chuyển khoản", "tóm tắt đơn" và trạng thái "Đơn đã thanh toán".
- **Đề xuất:** "200: mã đơn, id đơn, số tiền, nội dung chuyển khoản, trạng thái thanh toán". Tóm tắt đơn lấy qua `GET /me/orders/{id}`.

### BS-05: Trường của sản phẩm [Chặn]
- **Thiếu:** phản hồi của `GET /products` và `GET /products/{id}` thiếu ba trường mà Bảng 5.52 và các use case cần:
  - `stock` (số lượng còn): MH-02 "số lượng còn"; UC24 bước 2 cần biết tồn kho để báo "còn lại bao nhiêu".
  - Khía cạnh được khen nhiều nhất: thẻ sản phẩm MH-01 (Bảng 5.52).
  - Cờ sản phẩm mới: trạng thái "Sản phẩm mới chưa có đánh giá" (MH-02) và "vị trí dành cho sản phẩm mới" (MH-03, QT-03b).
- **Chưa rõ thêm:**
  - `brand` là chuỗi hay object `{id, name}`. Frontend cần `id` để lọc theo hãng.
  - Ảnh: danh sách trả `image_url` (một ảnh), còn trang quản trị nhận `images` (nhiều ảnh). Trang chi tiết có trả nhiều ảnh không?
- **Đề xuất sửa ô phản hồi:**
  - `GET /products`: "items (id, name, brand {id, name}, price, image_url, avg_star, review_count, stock, is_new, top_aspect {aspect, positive_ratio, n_total})".
  - `GET /products/{id}`: thêm "images, description, status".
- **Frontend đang làm:** đúng như đề xuất, đánh dấu `[ĐỀ XUẤT]` trong `src/api/types.ts`.

### BS-06: `GET /aspects` thiếu thứ tự hiển thị [Nhỏ]
- Mục 5.3.5 nói bảng `aspects` lưu "mã, tên tiếng Việt và thứ tự hiển thị", nhưng API chỉ trả "mã và tên tiếng Việt".
- **Đề xuất:** "200: mã, tên tiếng Việt và thứ tự hiển thị của mười khía cạnh".

### BS-07: `GET /recommendations` thiếu điểm từng khía cạnh [Nên có]
- **Thiếu:** phản hồi chỉ có điểm tổng hợp. MH-03 hiển thị điểm và số lượt nhắc của từng khía cạnh đã chọn (nguyên mẫu vẽ thanh cho từng khía cạnh). UC04 luồng 6a cũng cần biết khía cạnh nào dưới 8 lượt nhắc.
- **Đề xuất:** thêm "điểm đã làm mịn, số lượt nhắc và cờ đủ dữ liệu của từng khía cạnh được chọn".

### BS-08: Thứ tự đánh giá trên trang sản phẩm [Nhỏ]
- `GET /products/{id}/reviews` chưa ghi thứ tự sắp xếp. UC10 bước 6 nói đánh giá mới viết "hiển thị trên trang sản phẩm".
- **Đề xuất:** "sắp xếp mới nhất trước; đánh giá do người mua viết hiển thị ngay sau khi gửi, số liệu khía cạnh cập nhật ở lượt batch kế tiếp".

### BS-09: Kích thước trang mặc định [Nhỏ]
- Các endpoint có `page, size` chưa ghi `size` mặc định, và phản hồi có trả lại `size` hay không.
- **Đề xuất thêm vào quy ước chung:** "size mặc định 20 (đánh giá: 10); phản hồi phân trang gồm items, page, size, total".

### BS-10: Chưa có danh mục mã lỗi [Nên có]
- **Thiếu:** mục 5.3.8 yêu cầu "mỗi mã lỗi ở mục 5.3.7 và Phụ lục C có một thông điệp và hướng xử lý tương ứng", nhưng nhiều lỗi mới có mã trạng thái, chưa có tên mã.
- **Đề xuất:** thêm một bảng ngay sau Bảng 5.51, ví dụ "Bảng 5.xx. Danh mục mã lỗi". Mã nào đã có trong báo cáo thì giữ nguyên; các mã còn lại frontend và mock đang tạm dùng như sau:

  | Mã trạng thái | Mã lỗi | Khi nào |
  |---|---|---|
  | 422 | `VALIDATION_ERROR` | Dữ liệu không hợp lệ (chung), kèm chi tiết từng trường |
  | 422 | `TEXT_INVALID` | Văn bản phân tích tức thời rỗng hoặc dài quá (đã có) |
  | 401 | `UNAUTHORIZED` | Chưa đăng nhập, token hết hạn hoặc đã hủy |
  | 401 | `INVALID_CREDENTIALS` | Sai email hoặc mật khẩu (UC08 luồng 5a) |
  | 401 | `ACCOUNT_LOCKED` | Đăng nhập bằng tài khoản đã bị khóa (TC-55) |
  | 403 | `FORBIDDEN` | Sai vai trò |
  | 404 | `NOT_FOUND` | Không tìm thấy, gồm cả đơn của người khác |
  | 404 | `PRODUCT_UNAVAILABLE` | Thêm vào giỏ sản phẩm đã ngừng kinh doanh |
  | 409 | `EMAIL_EXISTS` | Đăng ký trùng email; dùng chung với UC19 (đã có ở C.1) |
  | 409 | `OUT_OF_STOCK` | Thêm vào giỏ vượt tồn kho (TC-29) và đặt hàng thiếu hàng (đã có) |
  | 409 | `PAYMENT_ALREADY_PROCESSED` | Gọi lại `POST /mock-pay` khi đã xử lý; Bảng 5.51 mới ghi "409 (đã xử lý)" |
  | 429 | `RATE_LIMITED` | Vượt giới hạn số lượt, kèm Retry-After |

### BS-11: Lý do khi người mua hủy đơn [Nhỏ]
- UC27 bước 5 ghi "nhập lý do", API có `reason`, nhưng chưa ghi trường này có bắt buộc không.
- **Đề xuất:** "reason (bắt buộc); thiếu lý do trả 422".

## B. Phụ lục C: Bảng C.1 (khu quản trị)

### BS-12: `GET /admin/orders` thiếu số đếm và sắp xếp [Chặn]
- **Thiếu:** MH-12 có "thẻ đếm theo trạng thái và số đơn cần hoàn tiền" và "sắp theo thời gian chờ"; nguyên mẫu có thêm lựa chọn "Chờ lâu nhất trước / Mới nhất trước". API chỉ có `status, q, page, size` và trả "danh sách đơn".
- **Đề xuất:**
  - Thêm tham số `sort (waiting_longest, newest)`.
  - Phản hồi thêm "counts: số đơn theo từng trạng thái và số đơn cần hoàn tiền".

### BS-13: API sản phẩm quản trị chưa đủ [Chặn]
- **Thiếu tham số lọc:** dòng `GET /admin/products` chỉ liệt kê thân yêu cầu của POST/PUT. MH-16 và UC15 bước 1 cần lọc theo hãng, sắp hết, hết hàng và trạng thái kinh doanh.
- **Thiếu `GET /admin/products/{id}`:** cần để mở MH-17 ở chế độ sửa. C.1 chỉ có GET danh sách và PUT.
- **Chưa định nghĩa "sắp hết":** chưa có ngưỡng tồn kho.
- **Đề xuất thêm vào C.1:**
  - "GET /admin/products: q, brand_id, stock_state (low, out), status, page, size".
  - "GET /admin/products/{id}: 200 sản phẩm kèm sku, stock, status, images".
  - Thêm câu: "Sắp hết khi tồn kho từ 1 đến N", với N do nhóm chọn. Mock đang dùng N = 5.

### BS-14: Ý nghĩa `quantity` khi điều chỉnh tồn kho [Nên có]
- **Thiếu:** chưa ghi `quantity` của từng loại điều chỉnh là số dương, số có dấu, hay số đếm thực tế.
- **Đề xuất:**
  - Nhập hàng: cộng `quantity`.
  - Hư hỏng, thất lạc: trừ `quantity`.
  - Kiểm kê: `quantity` là số đếm thực tế; hệ thống ghi phần chênh lệch vào lịch sử.
- **Frontend và mock đang làm:** đúng như đề xuất.

### BS-15: Bảng điều khiển thiếu dữ liệu cho MH-15 [Chặn]
- **Thiếu:** Bảng 5.52 ghi MH-15 có "thẻ chỉ số" và "chi tiết ô được chọn với phân bố khen, chê, trung vị". `GET /dashboard/aspects` chỉ trả `run_id` và ma trận gồm `smoothed_negative, n_total, enough_data, anomaly`. Như vậy không có số liệu cho thẻ chỉ số, không có phân bố khen/chê/trung tính và trung vị của từng ô, và chưa rõ `period` có định dạng gì.
- **Đề xuất:**
  - Phản hồi thêm "summary (số đánh giá, số sản phẩm, tỉ lệ chê chung)".
  - Mỗi ô thêm `n_pos, n_neg, n_neu`.
  - Mỗi khía cạnh thêm "trung vị điểm chê".
  - `period`: "7d, 30d, 90d, all".

### BS-16: Không có endpoint nhật ký thao tác [Chặn]
- **Thiếu:** MH-21 có "nhật ký thao tác" (Bảng 5.52), DR-09 nhắc bảng `audit_logs`, nhưng C.1 không có endpoint đọc nhật ký.
- **Đề xuất thêm dòng:** "GET /admin/audit-logs | UC19 | Quản trị hệ thống | page, size | 200: người thực hiện, thao tác, đối tượng, thời điểm".

### BS-17: Lời mời đặt mật khẩu chưa có endpoint và màn hình [Chặn]
- **Thiếu:**
  - UC19 bước 2 viết "hệ thống gửi lời mời đặt mật khẩu", và DR-01 ghi tài khoản nhân viên do quản trị hệ thống tạo.
  - Báo cáo không có endpoint nhận lời mời, không có màn hình để nhân viên đặt mật khẩu lần đầu.
  - Sitemap (Hình 5.9) và Bảng 5.52 cũng không có màn này.

  Hệ quả: tài khoản nhân viên mới tạo ra nhưng không đăng nhập được.
- **Đề xuất, chọn một:**
  - (a) Thêm "POST /auth/invitations/{token}/accept | Công khai | password (≥ 8 ký tự) | 204; 404 lời mời hết hạn", kèm một màn "Đặt mật khẩu" vào Bảng 5.52 và sitemap.
  - (b) Ghi rõ: ở Giai đoạn 1, quản trị viên đặt mật khẩu tạm khi tạo tài khoản; lời mời qua email là Giai đoạn 2.

### BS-18: Không có endpoint đặt lịch chạy định kỳ [Chặn]
- **Thiếu:** S5 ghi "chạy ngay hoặc theo lịch do quản trị viên đặt", và UC21 nói lượt chạy "tự bắt đầu theo lịch quản trị viên đã đặt"; nguyên mẫu MH-23 hiện "Lịch tự động: 02:00 hằng ngày". C.1 chỉ có `POST /admin/runs` để chạy ngay.
- **Đề xuất thêm dòng:** "GET, PUT /admin/runs/schedule | UC21 | Quản trị hệ thống | enabled, time (giờ:phút hằng ngày) | 200: lịch hiện hành".

### BS-19: Không có endpoint khôi phục phiên bản mô hình cũ [Nên có]
- **Thiếu:** UC20 bước 3 cho phép "chọn khôi phục một phiên bản cũ", kèm quy tắc "đi qua đúng hai điểm duyệt như một mô hình mới". C.1 không có endpoint cho thao tác này.
- **Đề xuất thêm dòng:** "POST /admin/models/{id}/restore | UC20 | Quản trị hệ thống | note | 200: phiên bản chuyển về ứng viên, sau đó duyệt theo UC22".

### BS-20: Tiến độ lượt chạy và báo cáo khác biệt [Nên có]
- **Thiếu:**
  - MH-23 có "tiến độ chạy lại", nhưng `GET /admin/runs` chưa có trường tiến độ.
  - `GET /admin/runs/{id}/diff` mới ghi "báo cáo khác biệt", chưa liệt kê trường. Nội dung đã được mô tả bằng lời ở QT-04 (đoạn ngay dưới Bảng 5.15) và UC23 bước 2.
- **Đề xuất:**
  - Lượt chạy thêm `progress` (0–1).
  - Báo cáo khác biệt gồm:
    - số sản phẩm đổi hạng và biên độ lớn nhất;
    - thay đổi sản phẩm đứng đầu từng khía cạnh;
    - tỉ lệ đảo cực kèm danh sách mẫu;
    - danh sách sản phẩm vào hoặc ra trạng thái chưa đủ dữ liệu;
    - cờ "bắt buộc kiểm mẫu".

### BS-21: Điều kiện bắt đầu chu kỳ cập nhật, tham số C và tiến độ dữ liệu trên MH-22 [Nên có]
- **Thiếu điều kiện kích hoạt:** QT-04 bước 2 (Bảng 5.14) chỉ ghi "kiểm tra điều kiện bắt đầu một chu kỳ tái huấn luyện", không nêu điều kiện cụ thể. Bản báo cáo trước có bốn tình huống: quản trị viên yêu cầu, quá 90 ngày từ lần huấn luyện trước, có từ 400 nhãn đã sửa, chỉ số PSI lớn hơn 0,2. Bản mới đã bỏ các tình huống này. Trong khi đó MH-22 vẫn hiển thị "tiến độ dữ liệu cho chu kỳ kế tiếp", nên cần một mốc để so.
- **Chưa rõ nguồn của C:** MH-22 hiển thị tham số C, nhưng C nằm ở bảng `aspect_priors`, không thuộc phiên bản mô hình; `GET /admin/models` chỉ ghi "T, τ".
- **Đề xuất:**
  - Đưa lại điều kiện kích hoạt vào QT-04 bước 2 (hoặc ghi rõ "chỉ khi quản trị viên yêu cầu").
  - Ghi `GET /admin/models` trả thêm "C hiện hành" và "số nhãn đã hiệu chỉnh tích lũy / mốc cần đạt".

### BS-22: CSKH không có quyền "mở đơn liên quan" [Nên có]
- **Thiếu:** UC16 bước 4 và MH-18 cho phép mở đơn liên quan từ một kết quả tra cứu, với quy tắc "thông tin nhận hàng chỉ xem được khi mở đơn với quyền tương ứng". Nhưng `GET /admin/orders/{id}` chỉ cho nhân viên bán hàng. Quản lý ngành hàng (cũng là tác nhân của UC16) cũng không có quyền này.
- **Đề xuất, chọn một:**
  - (a) Cho CSKH quyền chỉ đọc `GET /admin/orders/{id}`, phù hợp QT-05 nơi CSKH giữ A, R.
  - (b) Thêm "GET /reviews/{id}/order | UC16 | CSKH | 200: mã đơn, trạng thái, ngày giao, trạng thái thanh toán", không trả thông tin nhận hàng.
  - Ghi rõ quản lý ngành hàng có được mở đơn hay không.

### BS-23: Không có trạng thái "đã hoàn tiền" [Nên có]
- **Thiếu:** `payment_status` chỉ có `pending, succeeded, failed, refund_pending`. Đơn đã thanh toán trực tuyến mà bị hủy sẽ nằm mãi ở "cần hoàn tiền" (nhãn trên MH-12). Không có thao tác nào đánh dấu đã hoàn tiền.
- **Đề xuất, chọn một:**
  - (a) Thêm giá trị `refunded` và thao tác "Đánh dấu đã hoàn tiền" cho nhân viên bán hàng, ví dụ `PATCH /admin/orders/{id}/payment`.
  - (b) Ghi rõ trong mục 1.3 hoặc QT-06: "cần hoàn tiền" là trạng thái cuối, việc hoàn tiền nằm ngoài hệ thống.

## C. Chỗ báo cáo tự mâu thuẫn

### BS-24: Hàng rào IQR trên MH-15 thuộc giai đoạn nào [Nên có]
- **Mâu thuẫn:**
  - Phụ lục B, UC12 bước 4 (Giai đoạn 1): chọn một ô thì hiện "phân bố khen, chê, trung tính, trung vị và hàng rào IQR".
  - Bảng 5.52, MH-15: "Giai đoạn 2 thêm cảnh báo … hàng rào IQR và kết xuất".
- **Đề xuất:** bỏ "và hàng rào IQR" khỏi UC12 bước 4. Hàng rào IQR đi cùng cảnh báo bất thường ở UC13, tức Giai đoạn 2.

### BS-25: Thẻ sản phẩm trên trang danh mục [Nhỏ]
- **Mâu thuẫn:**
  - UC01 bước 2: thẻ gồm "tên, ảnh, giá, số sao trung bình, số lượt đánh giá".
  - Bảng 5.52, MH-01: thêm "khía cạnh được khen nhiều".
- **Đề xuất:** thêm vào UC01 bước 2 "và khía cạnh được khen nhiều nhất (nếu đủ dữ liệu)", rồi cập nhật API theo BS-05.

## D. Mục 5.3.2, 5.3.8 và Bảng 5.52: danh sách màn hình

### BS-26: Thiếu hai trang trong danh sách màn và sitemap [Nên có]
- **Trang Điều khoản sử dụng:** mục 4.1.4 và 5.3.8 nói tính chất mô phỏng của danh mục và của thanh toán được công bố "ở trang Điều khoản sử dụng của bản triển khai". Trang này không có trong Bảng 5.52 lẫn Hình 5.9. Frontend đã dựng trang này ở `/terms`.
- **Trang đặt mật khẩu từ lời mời:** xem BS-17.
- **Đề xuất:** thêm hai dòng vào Bảng 5.52 (ví dụ MH-24, MH-25 hoặc ghi "trang tĩnh") và vẽ thêm vào Hình 5.9.

## E. Phụ lục D: ảnh xuất từ nguyên mẫu

### BS-27: Ảnh chụp sẽ mâu thuẫn với chính báo cáo [Nên có]
Nếu chụp Hình D.1 → D.23 từ nguyên mẫu hiện tại, ảnh sẽ trái với các điểm sau trong báo cáo:

| Báo cáo ghi | Nguyên mẫu hiện tại |
|---|---|
| Bảng D.1: phông Raleway, nội dung 16–17 px, tiêu đề trang tác vụ 36–40 px, bo góc nút 10–12 px, vùng chạm 44 px | Be Vietnam Pro, nội dung 14 px, tiêu đề 20–26 px, bo góc 8 px, nút cao 40 px |
| Mục 4.1.4, 5.3.8: màn hình không có ghi chú trình diễn | Footer ghi "thanh toán trực tuyến là giả lập"; MH-08 có dải "MÔI TRƯỜNG GIẢ LẬP", "(giả lập)", "Mã QR minh họa" |
| Mục 5.3.1, 5.3.8: hai nút "Xác nhận đã thanh toán" và "Hủy giao dịch" | MH-08 ghi "Thanh toán thành công / Thanh toán thất bại" |
| Mục 4.1.4: không hiển thị thông tin định danh người viết | MH-02 hiện "Trần Minh K.", "Lê Thu H."… |
| Mục 6.1, Bảng 6.2: τ = 0,80 | MH-04 dùng 70%, MH-22 ghi τ 0,70 |

**Đề xuất:** sửa nguyên mẫu trước khi chụp. Danh sách đầy đủ theo từng màn ở `docs/DESIGN-SYNC.md`. Frontend đã chốt làm theo báo cáo.

## F. Chỗ báo cáo tự đánh dấu chưa xong

Liệt kê để tiện theo dõi; các mục này không ảnh hưởng tới việc dựng frontend.

- **Phần đầu:**
  - Tóm tắt báo cáo và Abstract: còn `[CẦN BỔ SUNG]`.
  - Mục lục đang trống.
  - Danh mục hình và danh mục bảng có 156 chỗ hiện "Content not found". Liên kết tham chiếu bị hỏng khi xuất PDF, cần cập nhật lại trường tham chiếu trước khi xuất.
- **Chương 5:**
  - 5.2.6: danh sách sản phẩm Nhóm B (số lượng, hãng, bậc `review_weight`) và từ khóa hãng.
  - 5.3.8: thay chỉ số mô hình minh họa ở MH-22, MH-23 bằng kết quả thật trước khi chụp ảnh.
- **Chương 6:**
  - 6.1: quá trình hiện thực từng chức năng; tốc độ học đã chọn và kết quả thử nghiệm bỏ bớt.
  - 6.2: kết quả các test case ở 5.3.9.
  - 6.3: kết chương.
  - Phía frontend đã có test tự động cho TC-01 → TC-59 trên mock (trừ các TC thuộc mô hình và batch); có thể dùng làm số liệu sau khi chạy lại với backend thật.
- **Chương 7:**
  - 7.1: đánh giá frontend (khả năng sử dụng, tương thích đa thiết bị, NF-06).
  - 7.2: kiểm thử tải backend.
  - 7.3.2, 7.3.4, 7.3.5: các thí nghiệm và phân tích lỗi.
  - 7.4: bảng đối chiếu yêu cầu.
  - 7.5: kết chương.
- **Chương 8:** 8.1, kết quả đạt được.
- **Phụ lục:**
  - Phụ lục D: chèn ảnh 23 màn (xem BS-27).
  - Phụ lục F: còn các ô `[Tên thành viên]`.
- **Tài liệu tham khảo:** 25 mục đang có ký hiệu (*): [5], [6], [10]–[14], [19]–[22], [28], [32]–[35], [39], [41], [43], [58], [61]–[65]. Nên rà lại trước khi nộp; ví dụ [5] còn thiếu tên hội nghị và số trang.
