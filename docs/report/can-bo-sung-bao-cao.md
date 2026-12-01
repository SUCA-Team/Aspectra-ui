# Những chỗ báo cáo cần bổ sung

Rà soát `bao-cao-do-an-chuyen-nganh.pdf`, bản in lúc 22:30 ngày 24/11, khi dựng frontend và nối API. Các đoạn được chỉnh trong bản này in chữ màu vàng đậm.

**Lưu ý 01/12/2026:** bản báo cáo của backend là v4.10.9 (30/11), **không có** phần lớn BS-01 → BS-27. Số bảng cũng khác: 5.51 → 5.56 (API), 5.52 → 5.57 (màn hình), test case tới TC-63. Đối chiếu ở [`docs/backend/noi-backend.md`](../backend/noi-backend.md) và [`docs/backend/gui-backend.md`](../backend/gui-backend.md). Số bảng trong file này vẫn theo bản 22:30.

Mức độ:

- **[Chặn]**: thiếu thì không nối API thật được cho màn đó.
- **[Nên có]**: làm được nhưng phải tự đoán.
- **[Nhỏ]**: chỉ cần ghi cho rõ.

## Kết quả đối chiếu bản 22:30

**Cả 27 mục BS-01 → BS-27 của lần rà trước đã được bổ sung.** Bảng dưới ghi mỗi mục được sửa ở đâu, để tiện kiểm tra lại.

| Mã | Đã bổ sung ở | Nội dung đã thêm |
|---|---|---|
| BS-01 | Bảng 5.51 | `POST /orders` trả `201: id, code, status, total` |
| BS-02 | Quy ước dưới Bảng 5.51 | `redirect_url` là đường dẫn tương đối `/payment/{payment_id}` |
| BS-03 | Bảng 5.51 | `GET /me/orders/{id}` đủ mã đơn, ngày đặt, trạng thái, thanh toán, dòng đơn, tiền, lý do hủy |
| BS-04 | Bảng 5.51 | `GET /mock-pay` trả id và mã đơn, số tiền, nội dung chuyển khoản, trạng thái thanh toán |
| BS-05 | Bảng 5.51, Bảng 5.52 (MH-01) | Sản phẩm có `brand {id, name}`, `stock`, `is_new`, `images`, `status`; thẻ MH-01 bỏ "khía cạnh được khen nhiều" |
| BS-06 | Bảng 5.51 | `GET /aspects` trả thứ tự hiển thị |
| BS-07 | Bảng 5.51 | Gợi ý trả điểm, số lượt khen, số lượt nhắc, cờ đủ dữ liệu của từng khía cạnh |
| BS-08 | Bảng 5.51 | Đánh giá sắp mới nhất trước |
| BS-09 | Quy ước dưới Bảng 5.51 | `size` mặc định 20 (đánh giá 10), tối đa 50; phản hồi có `size` |
| BS-10 | Bảng C.2 (mới) | Danh mục 22 mã lỗi kèm cách giao diện xử lý |
| BS-11 | Bảng 5.51 | `reason (bắt buộc)`, thêm 422 |
| BS-12 | Bảng 5.51 | `GET /admin/orders` có `sort` và `counts` |
| BS-13 | Bảng C.1, UC15 | Tham số lọc, `GET /admin/products/{id}`, "sắp hết" là tồn 1–5 |
| BS-14 | Bảng C.1, UC15 | Ý nghĩa `quantity` của nhập hàng, hư hỏng, kiểm kê |
| BS-15 | Bảng C.1, UC12, Bảng 5.52 | `summary`, `n_pos/n_neg/n_neu` từng ô, trung vị điểm chê, `period (7d, 30d, 90d, all)` |
| BS-16 | Bảng C.1 | `GET /admin/audit-logs` |
| BS-17 | UC19, Bảng C.1, Bảng 5.52, Bảng 8.2 | GĐ1: quản trị viên đặt mật khẩu ban đầu; lời mời qua email chuyển sang GĐ2 |
| BS-18 | Bảng C.1, UC21, Bảng 5.52 | `GET, PUT /admin/runs/schedule` |
| BS-19 | Bảng C.1, Bảng 5.52 | `POST /admin/models/{id}/restore` |
| BS-20 | Bảng C.1 | `progress` của lượt chạy; các trường của báo cáo khác biệt |
| BS-21 | Bảng 5.14, đoạn dưới Bảng 5.14, Bảng C.1 | Điều kiện kích hoạt (90 ngày, PSI > 0,2) và điều kiện cho phép (400 nhãn); C lấy từ `aspect_priors` |
| BS-22 | UC16, Bảng C.1, Bảng 5.52 | `GET /reviews/{id}/order`, tóm tắt đơn không gồm thông tin nhận hàng |
| BS-23 | Bảng 5.44, QT-06, UC28 luồng 3b, Bảng 5.51 | Trạng thái `refunded` và `PATCH /admin/orders/{id}/payment` |
| BS-24 | UC12 | Hàng rào IQR đi cùng cảnh báo ở UC13 (GĐ2) |
| BS-25 | Bảng 5.52 | Hết mâu thuẫn, xem BS-05 |
| BS-26 | Mục 5.3.2, 5.3.8, Bảng 5.52 | Thêm trang tĩnh Điều khoản sử dụng |
| BS-27 | Mục 4.1.4, 5.3.8, Bảng D.1, Phụ lục D | D.1 đổi theo nguyên mẫu; ngoại lệ dòng nhắc thanh toán giả lập; tên nút MH-08; τ = 0,80 dùng đúng giá trị thật |

Phía code đã chỉnh theo đúng các nội dung trên: kiểu dữ liệu, mock, test và token giao diện.

Phần board còn lệch báo cáo, như tên người viết ở MH-02, τ = 0,70 ở MH-04 và MH-22, hay nút "gửi lời mời" ở MH-21, là việc sửa board chứ không phải sửa báo cáo. Các chỗ này ghi ở [`docs/DESIGN-SYNC.md`](../DESIGN-SYNC.md).

## Còn lại sau bản 22:30

| Mã | Vị trí trong báo cáo | Nội dung | Mức |
|---|---|---|---|
| BS-28 | 5.3.5 (Bảng 5.45), UC28 luồng 3b | Đánh dấu đã hoàn tiền "ghi lịch sử" nhưng không có chỗ lưu hợp lệ | Nên có |
| BS-29 | Bảng 5.51 | "id" trong phản hồi `GET /mock-pay` là id của gì | Nhỏ |
| BS-30 | 1.3, UC19, Bảng 8.2 | Không có chức năng đổi mật khẩu | Nhỏ |
| BS-31 | 5.3.5 (Bảng 5.45), UC19 | Nhật ký thao tác ghi những thao tác nào | Nhỏ |
| BS-32 | UC20, Bảng C.1 | Khôi phục phiên bản khi đang có một ứng viên khác | Nhỏ |
| BS-33 | Bảng C.1 (`GET /dashboard/aspects`) | `period` lọc theo mốc thời gian nào | Nhỏ |
| BS-34 | Hình 5.9 | Kiểm tra hình sitemap đã vẽ trang Điều khoản sử dụng | Nhỏ |
| BS-35 | Bảng 5.51, UC25 | Phí giao hàng hiển thị trước khi đặt lấy từ đâu | Nhỏ |
| BS-36 | Bảng 5.51, UC26 luồng 7b | Đơn chờ thanh toán không có cách mở lại trang thanh toán | Nên có |
| BS-37 | UC04, Bảng 5.51 | Câu giải thích và thứ tự khi bằng điểm của gợi ý | Nên có |
| BS-38 | Bảng 5.51 | Khía cạnh nổi bật trong danh sách sản phẩm | Nên có |
| BS-39 | 5.3.8, Bảng D.1, Bảng 5.52 | Ngôn ngữ thiết kế theo theme Sao vàng | Nên có |
| BS-40 | Bảng 5.51 | Ảnh sản phẩm trong dòng đơn hàng | Nhỏ |
| BS-41 | 8.2 | Nhiều ngành hàng | Nhỏ |
| BS-42 | Bảng 5.51, C.1 | Sắp xếp theo cột ở khu nhân viên | Nên có |
| BS-43 | UC17, Bảng B.7, C.1, 5.52, 5.45 | Ba trạng thái xử lý của hàng đợi sàng lọc | Chặn |
| BS-44 | Bảng 5.8, 5.51, 5.52, 5.3.6 | Mục phản hồi dịch vụ trên trang sản phẩm | Chặn |
| BS-45 | UC24, UC25, Bảng 5.51 | Mua ngay không qua giỏ hàng | Chặn |
| BS-46 | 5.3.8 | Nút Liên hệ và Lên đầu | Nhỏ |
| BS-47 | Bảng 5.51, 5.52 | Trang liên hệ, gửi email | Nên có |
| BS-48 | Bảng 5.52 | Sản phẩm đã lưu | Nhỏ |
| BS-49 | UC05, Bảng 5.52, C.1 | Màn so sánh sản phẩm | Nên có |
| BS-50 | 5.3.8, Bảng 5.52 | Chi tiết giao diện thêm ở khu mua sắm | Nhỏ |
| BS-51 | UC03, 5.3.8, Bảng 5.52 | Biểu đồ mười khía cạnh ở MH-02 | Nhỏ |
| BS-52 | 4.4, 5.1.1, 5.1.3, 5.3.2, Hình 5.9, 5.3.8, 8.2, Phụ lục D | Ba trang mới và các chức năng Giai đoạn 2 đã dựng giao diện | Nên có |
| BS-53 | 4.1.4 | Dữ liệu lưu trên trình duyệt và dữ liệu gửi ở trang Liên hệ | Nên có |
| BS-54 | 4.1.4, 5.3.8 | Chính sách bán hàng và nguồn ảnh sản phẩm trên giao diện | Nhỏ |
| BS-55 | 5.3.9 | Test case cho phần làm thêm | Nhỏ |

### BS-28: Lưu lần đánh dấu đã hoàn tiền ở đâu [Nên có]
- **Mâu thuẫn:**
  - UC28 luồng 3b ghi: "hệ thống chuyển thanh toán sang đã hoàn tiền và ghi lịch sử kèm người thực hiện".
  - Lúc đó đơn đã ở trạng thái đã hủy và giữ nguyên. Bảng 5.45 lại đặt cho `order_status_history` ràng buộc "CHECK trạng thái trước khác trạng thái sau", nên không thêm được dòng `cancelled → cancelled`.
  - `audit_logs` (Bảng 5.45) chỉ ghi duyệt mô hình, duyệt công bố, khóa tài khoản. Bảng `payments` cũng không có cột người thực hiện hay thời điểm hoàn tiền.
- **Đề xuất, chọn một:**
  - (a) Thêm vào `payments` các cột `refunded_at`, `refunded_by`, `refund_note`. `GET /me/orders/{id}` và `GET /admin/orders/{id}` trả thêm "thông tin hoàn tiền: người thực hiện, thời điểm, ghi chú".
  - (b) Ghi thao tác này vào `audit_logs`, rồi bổ sung vào cột "Lý do" của `audit_logs` ở Bảng 5.45.
- **Frontend đang làm:** theo (a). Đơn có trường `refund: { actor, note, refunded_at }`, giao diện ghép vào dòng thời gian của đơn.

### BS-29: "id" trong phản hồi `GET /mock-pay/{payment_id}` [Nhỏ]
- Bảng 5.51 ghi "200: id và mã đơn, số tiền…". Câu này đọc được hai cách: id của thanh toán, hoặc id của đơn.
- MH-08 cần id đơn để chuyển sang MH-09 (`/checkout/result/{order_id}`) khi người mua mở lại trang thanh toán.
- **Đề xuất sửa:** "200: id đơn, mã đơn, số tiền, nội dung chuyển khoản, trạng thái thanh toán".
- **Frontend đang làm:** hiểu là id đơn (`order_id`).

### BS-30: Không có chức năng đổi mật khẩu [Nhỏ]
- UC19 cho quản trị viên đặt mật khẩu ban đầu và trao trực tiếp cho nhân viên. Báo cáo không có thao tác đổi mật khẩu, nên nhân viên dùng mãi mật khẩu đó. Người mua cũng không đổi được mật khẩu.
- **Đề xuất, chọn một:**
  - Ghi vào mục 1.3 (ngoài phạm vi GĐ1) và Bảng 8.2 (GĐ2): "đổi mật khẩu, quên mật khẩu".
  - Hoặc thêm `PATCH /auth/me/password | UC08 | Thành viên | current_password, new_password (≥ 8 ký tự) | 204; 401, 422`.

### BS-31: Nhật ký thao tác ghi những gì [Nhỏ]
- Bảng 5.45 ghi `audit_logs` dùng để "ghi vết duyệt mô hình, duyệt công bố, khóa tài khoản". MH-21 hiển thị nhật ký này, nhưng báo cáo chưa nói các thao tác khác có được ghi không.
- **Đề xuất:** liệt kê đủ ở DR-09 hoặc Bảng 5.45, ví dụ: tạo tài khoản, đổi vai trò, khóa, mở khóa, duyệt, từ chối, khôi phục mô hình, tạo lượt chạy, duyệt hoặc từ chối công bố, đổi lịch chạy.
- **Frontend đang làm:** mock ghi đủ các thao tác trên, mã thao tác dạng chữ, ví dụ `user.lock`, `model.restore`.

### BS-32: Khôi phục phiên bản khi đang có ứng viên khác [Nhỏ]
- UC20 cho khôi phục phiên bản đã ngừng dùng về ứng viên. Dữ liệu mẫu MH-22 lại đang có sẵn một ứng viên chờ duyệt. Báo cáo chưa nói có được có hai ứng viên cùng lúc không.
- **Đề xuất:** "Tại mỗi thời điểm có tối đa một ứng viên; khôi phục khi đã có ứng viên trả 409 INVALID_TRANSITION". Nếu chốt như vậy, thêm chỉ mục duy nhất một phần vào `model_versions` ở Bảng 5.45, tương tự ràng buộc đã có cho phiên bản đang hoạt động.
- **Frontend đang làm:** mock cho phép nhiều ứng viên.

### BS-33: `period` của bảng điều khiển [Nhỏ]
- `GET /dashboard/aspects` nhận `period (7d, 30d, 90d, all)` nhưng chỉ đọc lượt đã công bố. Báo cáo chưa nói khoảng thời gian tính theo ngày đăng của đánh giá hay theo thời điểm chạy lượt.
- **Đề xuất thêm câu:** "period lọc theo ngày đăng của đánh giá; số liệu tính lại từ nhãn của lượt đã công bố".

### BS-34: Hình 5.9 [Nhỏ]
- Đoạn văn mục 5.3.2 đã thêm trang tĩnh Điều khoản sử dụng. Cần kiểm tra Hình 5.9 có vẽ thêm trang này chưa. Bản PDF không cho trích chữ trong hình nên không đối chiếu tự động được.

### BS-35: Phí giao hàng trước khi đặt [Nhỏ]
- UC25 ghi phí giao hàng "cố định theo cấu hình", MH-07 hiện phí giao và tổng thanh toán trước khi bấm đặt. Nhưng chưa có điểm cuối nào trả phí này trước khi đơn được tạo; chỉ `GET /me/orders/{id}` trả `shipping_fee` sau khi đặt.
- **Đề xuất, chọn một:**
  - `GET /cart` trả thêm `shipping_fee`.
  - Hoặc ghi rõ phí giao là hằng số công bố cùng giao diện, ví dụ 30.000 ₫.
- **Frontend đang làm:** dùng hằng số 30.000 ₫ theo board (`SHIPPING_FEE`).

### BS-36: Thanh toán lại đơn đang chờ thanh toán [Nên có]
- UC26 luồng 7b: người mua rời trang thanh toán thì đơn giữ trạng thái chờ thanh toán, "người mua thanh toán lại hoặc tự hủy". Trang thanh toán giả lập mở theo `/payment/{payment_id}`, nhưng `GET /me/orders/{id}` không trả `payment_id` hay `redirect_url`. Vì vậy từ MH-09 hoặc MH-10 không mở lại được trang thanh toán.
- **Đề xuất sửa ô phản hồi `GET /me/orders/{id}`:** thêm "payment_id (để thanh toán lại khi đơn chờ thanh toán)".
- **Frontend đang làm:** đọc trường `payment_id`; mock đã trả trường này. Nút "Thanh toán ngay" có ở MH-09 và sẽ có ở MH-10.

### BS-37: Câu giải thích và thứ tự khi bằng điểm ở `GET /recommendations` [Nên có]
- UC04 bước 6 chỉ có một câu mẫu "được xếp cao vì …", áp dụng cho mọi sản phẩm thì hạng cuối cũng ghi "được xếp cao". Luồng 6a yêu cầu nêu chưa đủ dữ liệu nhưng chưa có câu mẫu. Điểm hiển thị làm tròn 0–100 nên hay trùng nhau, báo cáo chưa nói sản phẩm nào đứng trước.
- **Đề xuất thêm vào UC04 và mục 5.3.6:**
  - Ba hạng đầu, và không quá nửa trên của danh sách: "Được xếp cao vì 96% đánh giá khen camera trên 24 lượt nhắc, 100% đánh giá khen giá cả trên 20 lượt nhắc." (hai khía cạnh điểm cao nhất).
  - Các hạng sau: "Xếp hạng như vậy vì …", kể đủ các khía cạnh được chọn; quá ba khía cạnh thì nêu cao nhất và thấp nhất.
  - Khía cạnh dưới 8 lượt nhắc: thêm câu "Chưa đủ dữ liệu ở camera (5 lượt nhắc)."
  - Bằng điểm sau khi làm tròn 0–100: sản phẩm có tổng số lượt nhắc ở các khía cạnh được chọn nhiều hơn đứng trước.
- **Frontend đang làm:** mock làm đúng như trên. Màn MH-03 chỉ hiển thị `explanation` và thứ tự do backend trả, nhưng mục "Điểm phù hợp được tính thế nào?" có ghi quy tắc bằng điểm, nên backend cần làm theo.

### BS-38: Khía cạnh nổi bật trong danh sách sản phẩm [Nên có]
- Thẻ sản phẩm (MH-01, MH-02) của theme Sao vàng hiện nhãn "96% khen pin, 26 lượt" và dòng "Hay bị chê: tính năng 40%, 10 lượt". `GET /products` hiện chỉ trả giá, sao, số đánh giá, tồn kho; gọi `GET /products/{id}/aspects` cho từng thẻ thì quá nhiều lời gọi.
- **Đề xuất thêm vào ô phản hồi `GET /products` (Bảng 5.51):** "top_praise, top_complaint: khía cạnh có tỉ lệ khen, tỉ lệ chê cao nhất trong các khía cạnh đủ 8 lượt nhắc, không tính Đánh giá chung; mỗi giá trị gồm aspect, ratio, n_total, hoặc null". Các nơi khác trả cùng bản rút gọn sản phẩm cũng có hai trường này.
- **Frontend đang làm:** hai trường để tùy chọn; backend chưa trả thì thẻ ẩn nhãn và dòng chê, phần còn lại vẫn dùng được.

### BS-39: Ngôn ngữ thiết kế theo theme Sao vàng [Nên có]
- Mục 5.3.8 ghi "xanh dương và trắng làm tông chủ đạo", trang chủ chỉ có ô tìm kiếm, bộ lọc và lưới. Code đã đổi sang theme Sao vàng theo góp ý của giảng viên.
- **Đề xuất sửa:**
  - 5.3.8, đoạn "Ngôn ngữ thiết kế": xanh lam dịu cho thanh đầu trang, nút và chân trang; vàng sao cho banner, nhãn khen, mục đang chọn và nút mua; vàng chỉ làm nền, không làm màu chữ.
  - Bảng D.1: cập nhật các dòng màu theo bảng "Màu của theme Sao vàng" ở `docs/DESIGN-SYNC.md`; thêm cỡ 40 px cho tiêu đề banner.
  - Bảng 5.52, MH-01: thêm banner theo nhu cầu, bảng xếp hạng người mua khen, gợi ý theo túi tiền; thêm UC04 vào cột use case vì banner và bảng xếp hạng gọi `GET /recommendations`.
  - Bảng 5.52, MH-01 và MH-02: thẻ sản phẩm có ngăn xem nhanh tỉ lệ khen từng khía cạnh (dừng chuột 1 giây, màn cảm ứng có nút), gọi `GET /products/{id}/aspects`.
  - 5.3.8: khối giới thiệu của MH-05 và banner MH-04 dùng nền vàng có chiều sâu và tấm kính mờ; MH-05 lấy máy và số liệu thật từ `GET /recommendations`.
  - Phụ lục D: ảnh 23 màn chụp từ app thay cho board cũ.

### BS-40: Ảnh sản phẩm trong dòng đơn hàng [Nhỏ]
- `GET /me/orders/{id}` trả mỗi dòng gồm tên, đơn giá, số lượng nhưng không có ảnh. MH-08, MH-10, MH-11 hiện ảnh từng máy.
- **Đề xuất:** thêm `image_url` (ảnh đại diện hiện hành của sản phẩm, có thể null) vào dòng đơn.
- **Frontend đang làm:** trường tùy chọn; không có thì dùng hình minh họa.

### BS-41: Nhiều ngành hàng [Nhỏ]
- Menu danh mục đã dựng theo ngành hàng (`src/config/categories.ts`) để sau này thêm bàn phím, chuột, tai nghe. Báo cáo hiện chỉ có điện thoại.
- **Đề xuất ghi vào mục 8.2 (hướng phát triển):** bảng `categories`; `products.category_id`; `GET /categories`; tham số `category` cho `GET /products`, `GET /brands`.
- **Cần nói rõ giới hạn:** mười khía cạnh và mô hình ACSA học từ UIT-ViSFD chỉ áp dụng cho điện thoại. Ngành khác cần bộ khía cạnh và dữ liệu riêng; trước khi có thì chỉ bán hàng thường, không có khen chê, gợi ý và bảng xếp hạng theo khía cạnh.

### BS-42: Sắp xếp theo cột ở khu nhân viên [Nên có]
- Nhóm muốn mọi danh sách của nhân viên sắp xếp được hai chiều theo từng cột. Danh sách chia trang ở máy chủ nên frontend không tự sắp xếp được; Bảng 5.51 và Phụ lục C hiện chỉ có `sort` (`waiting_longest`, `newest`) của `GET /admin/orders`.
- **Đề xuất:** thêm hai tham số tùy chọn `sort_by` và `order` (`asc`, `desc`; mặc định `asc`), sắp xếp trước khi chia trang, giá trị trống luôn ở cuối, cột hoặc chiều sai trả 422 `VALIDATION_ERROR`:

| Điểm cuối | `sort_by` nhận |
|---|---|
| `GET /admin/orders` | `code`, `created_at`, `customer_name`, `total`, `status` (theo tiến trình đơn), `payment` (theo trạng thái thanh toán) |
| `GET /admin/products` | `name`, `price`, `stock`, `avg_star` (chưa có đánh giá coi là trống), `status` |
| `GET /reviews/search` | `created_at`, `star`, `product`, `confidence` (độ tin cậy thấp nhất trong các nhãn), `source` |
| `GET /admin/users` | `full_name`, `role`, `is_locked`, `last_login_at` |
| `GET /admin/audit-logs` | `created_at`, `actor`, `action`, `target` |

- **Không cần đổi API:** ma trận MH-15, lịch sử tồn kho MH-17, bảng phiên bản MH-22, lịch sử lượt chạy MH-23. Các điểm cuối này trả trọn danh sách nên frontend tự sắp xếp và chia trang.
- **Frontend đang làm:** gửi `sort_by`, `order` như trên, mock đã hỗ trợ. MH-12 sắp theo thời điểm đặt vẫn dùng `sort` của Bảng 5.51. Số dòng mỗi trang cho chọn 10, 20, 50 (trong giới hạn `size` tối đa 50).
- **Khu mua sắm:** các danh sách cũng cho chọn số dòng mỗi trang (10, 20, 50); MH-03 chọn 5, 10, 20 và chia trang ở giao diện trên tối đa 20 kết quả của `GET /recommendations`. Ghi thêm vào Bảng 5.52.

### BS-43: Ba trạng thái xử lý của hàng đợi sàng lọc (UC17, MH-19) [Chặn]
- Bảng B.7 và C.1 có hàng đợi và bốn thao tác, nhưng một mục chỉ có "chưa xử lý" hoặc "đã xử lý". Nhóm cần thêm **đang xử lý**, để nhiều chuyên viên cùng làm mà không trùng việc và biết ai đang giữ mục nào.
- MH-19 đã dựng trên mock (30/11). Đặc tả chạy được cho backend: `src/mocks/routes/moderation.ts`; điều kiện nghiệm thu: `src/api/api.moderation.test.ts` (12 ca); kiểu dữ liệu: khối UC17 trong `src/api/types.ts`. Chưa có backend thì tắt `PHASE2.moderation` ở `src/config/features.ts`, mọi lối vào tự ẩn.

**Vòng đời**

| Từ | Thao tác | Sang | Điều kiện | Sai điều kiện |
|---|---|---|---|---|
| (chưa có) | Hệ thống đưa vào, hoặc CSKH chuyển từ MH-18 | `pending` | Đánh giá chưa có mục chưa xong | Trả về mục đang có (200) |
| `pending` | Nhận | `in_progress` | Chưa ai giữ | 409 `INVALID_TRANSITION` |
| `in_progress` | Nhận lại | `in_progress` | Chính người đang giữ: không đổi gì. Người khác: chỉ khi người giữ để quá 1 tiếng | 409 `INVALID_TRANSITION` |
| `in_progress` | Trả lại | `pending` | Người đang giữ | 409 `INVALID_TRANSITION` |
| `in_progress` | Duyệt, sửa rồi duyệt, chuyển bộ phận, từ chối | `resolved` | Người đang giữ | 409 `INVALID_TRANSITION` |
| `resolved` | Mọi thao tác | | Trạng thái cuối (mỗi nhãn chỉ rà soát một lần) | 409 `ALREADY_REVIEWED` |

Nhận mục phải là một lệnh cập nhật có điều kiện, để hai người bấm cùng lúc chỉ một người được: `UPDATE … SET status = 'in_progress', assignee_id = :me, claimed_at = now() WHERE id = :id AND (status = 'pending' OR (status = 'in_progress' AND claimed_at < now() - interval '1 hour'))`. Không có dòng nào đổi thì trả 409.

**Điểm cuối** (quyền: CSKH)

| Điểm cuối | Tham số | Phản hồi |
|---|---|---|
| `GET /review-queue` (đã có, thêm tham số) | `status`, `kind`, `q`, `mine`, `sort_by` (`risk`, `created_at`, `updated_at`, `star`, `product`), `order`, `page`, `size` | `items`, `page`, `size`, `total`; `counts` theo ba trạng thái (cùng `kind`, `q`; không phụ thuộc `status`, `mine`); `my_resolved_today` |
| `GET /review-queue/{id}` (mới) | | Như một mục trong danh sách, thêm `history` |
| `POST /review-queue` (mới) | `review_id`, `kind`, `note` | 201 mục mới; 200 khi đã có mục chưa xong; 409 `ALREADY_REVIEWED` |
| `POST /review-queue/{id}/claim` (mới) | | 200 mục đã nhận |
| `POST /review-queue/{id}/release` (mới) | | 200 mục đã trả lại |
| `POST /review-queue/{id}/resolve` (đã có) | `action`, `labels`, `target`, `reason` | 200 mục đã xử lý |

Thứ tự mặc định: cần xử lý theo rủi ro cao trước, cùng mức thì chờ lâu trước; đang xử lý thì mục của người gọi trước; đã xử lý thì mới nhất trước. Mỗi mục kèm `is_mine` và `can_claim` do máy chủ tính, giao diện không lặp lại quy tắc 1 tiếng.

**Kiểm tra của `resolve`** (sai trả 422 `VALIDATION_ERROR`)
- `approve`: không được có nhãn đã sửa. `correct`: phải có ít nhất một nhãn khác mô hình.
- `approve`, `correct` khi đối tượng đang là `irrelevant`: phải đổi đối tượng trước.
- `retarget`: `target` hợp lệ và khác đối tượng hiện tại; có thể kèm `labels`; `reason` là ghi chú cho bộ phận nhận.
- `reject`: bắt buộc `reason`.

**Hệ quả**
- `reject`, hoặc đổi sang `irrelevant`: `moderation_status = rejected`. Còn lại: `visible`.
- Nhãn chốt (trừ khi từ chối) ghi vào `label_reviews`, `review_status` là `confirmed` hoặc `corrected`; hết dấu "chưa chắc chắn"; vào thống kê ở lượt chạy kế tiếp. Số nhãn `corrected` cộng vào tiến độ 400 nhãn (QT-04, MH-22).
- Ghi nhật ký thao tác `review.approve`, `review.correct`, `review.retarget`, `review.reject`.

**Bảng đề xuất** `review_queue_items`: `id`, `review_id`, `kind`, `status`, `risk`, `reasons` (jsonb), `assignee_id` null, `claimed_at` null, `action` null, `target` null, `reason` null, `resolver_id` null, `resolved_at` null, `created_at`. Ràng buộc: chỉ mục duy nhất một phần trên `review_id` với `status <> 'resolved'`; CHECK `in_progress` phải có `assignee_id` và `claimed_at`; CHECK `resolved` phải có `action`, `resolver_id`, `resolved_at`. Bảng `review_queue_events` (`item_id`, `type`, `actor_id` null, `note`, `created_at`) cho phần lịch sử.

**Nhóm đã chốt (30/11)**
- Thời hạn giữ mục: 1 tiếng. Quá hạn thì người khác nhận thay được; chưa ai nhận thay thì người giữ vẫn xử lý được.
- Mức rủi ro: giữ công thức tạm tới khi nối backend và tinh chỉnh xong mô hình. Gắn cờ spam hoặc ngôn từ, người viết sửa nhãn, hoặc nhãn dưới 60% là cao; không liên quan là thấp; còn lại là vừa.

**Cần ghi thêm vào báo cáo**
- Bình luận CSKH chuyển tay từ MH-18 vẫn hiển thị cho tới khi xử lý; chỉ cổng kiểm duyệt tự động mới giữ lại.
- `GET /reviews/search` thêm trường `queue` (`id`, `status`) để MH-18 biết đánh giá đã ở hàng đợi.

### BS-44: Mục phản hồi dịch vụ trên trang sản phẩm [Chặn]
- Bảng 5.8 (hành động B) ghi bình luận về người bán, vận chuyển, nền tảng hiển thị "ở mục phản hồi dịch vụ riêng" và không tính vào thống kê, nhưng Bảng 5.52 (MH-02) chưa có mục này và `GET /products/{id}/reviews` chưa phân biệt đối tượng.
- **Đề xuất:** thêm tham số `target` cho `GET /products/{id}/reviews`: `product` (mặc định), `service` (gộp ba loại), `seller`, `shipping`, `platform`; giá trị khác trả 422. Mỗi đánh giá kèm `feedback_target`. Thêm mục "Phản hồi về dịch vụ" vào thành phần của MH-02.
- **Cần nói rõ ở 5.3.6:** số sao và số đánh giá của sản phẩm (`avg_star`, `review_count`) chỉ tính bình luận có đối tượng là sản phẩm, để khớp "chỉ loại thứ nhất nên tính vào điểm của sản phẩm" (QT-02).
- **Frontend đang làm:** mục riêng dưới danh sách đánh giá, lọc theo ba loại, phân trang; không có phản hồi thì ẩn. Cùng cờ `PHASE2.moderation`: backend chưa hỗ trợ `target` thì phải tắt cờ, nếu không mục này sẽ lặp lại đánh giá sản phẩm.

### BS-45: Mua ngay không qua giỏ hàng [Chặn]
- Báo cáo chưa nói tới nút **Mua ngay** (MH-02), còn UC25 và `POST /orders` luôn đặt cả giỏ rồi xóa giỏ. Mua ngay qua giỏ thì kèm luôn các sản phẩm khác đang có trong giỏ.
- **Đề xuất:**
  - `POST /orders` nhận thêm `items` (tùy chọn): danh sách `{product_id, quantity}`. Có `items` thì đơn chỉ gồm các dòng đó, **không đọc và không xóa giỏ hàng**; không có thì đặt cả giỏ như hiện nay.
  - `items` rỗng, trùng sản phẩm, sản phẩm không tồn tại hoặc số lượng dưới 1: 422 `VALIDATION_ERROR`. Hết hàng hoặc ngừng bán: 409 `OUT_OF_STOCK` kèm `product_id` như hiện nay. `Idempotency-Key`, trừ tồn kho, đơn giá lúc đặt giữ nguyên quy tắc.
  - UC25: thêm luồng thay thế "1a. Người mua bấm Mua ngay: hệ thống mở trang đặt hàng với đúng sản phẩm đó, giỏ hàng giữ nguyên"; tiền điều kiện đổi thành "giỏ có sản phẩm còn hàng, hoặc mua ngay một sản phẩm còn hàng"; luồng 3b với Mua ngay thì đưa về trang sản phẩm.
  - Thêm test case: giỏ có sản phẩm khác, mua ngay một máy thì đơn chỉ có máy đó và giỏ không đổi.
- **Frontend đang làm:** Mua ngay mở `/checkout?buy=12:2`. Nút "Đặt lại đơn hàng" (MH-09) cũng đi đường này nên chỉ đặt lại đúng đơn cũ. Backend chưa nhận `items` mà đã nối thì đơn sẽ thành cả giỏ, nên phải có trước khi nối MH-07.

### BS-46: Nút Liên hệ và Lên đầu [Nhỏ]
- Mục 5.3.8 tả khung trang khu mua sắm gồm thanh đầu trang, hàng danh mục và chân trang, chưa có hai nút nổi ở góc phải dưới.
- **Đề xuất ghi thêm:** nút Lên đầu hiện khi cuộn quá 600 px; nút Liên hệ mở khung hỗ trợ gồm các kênh của cửa hàng và lối tắt tới đơn hàng, hướng dẫn mua hàng, đổi trả, bảo hành. Khi MH-14 (Giai đoạn 2) xong thì có thêm mục gửi yêu cầu hỗ trợ.
- **Frontend đang làm:** kênh liên hệ lấy từ `src/config/contact.ts`, để trống thì không hiện. Khung hỗ trợ hiện có hotline, Zalo và lối tới trang Liên hệ (BS-47).

### BS-47: Trang liên hệ, gửi email [Nên có]
- Nhóm thêm trang `/contact`: biểu mẫu gửi email cho cửa hàng, kèm hotline, Zalo, giờ làm việc. Báo cáo chưa có trang này; MH-14 (UC11) là yêu cầu hỗ trợ có mã theo dõi và phải đăng nhập, khác mục đích.
- **Đề xuất:** `POST /contact` (công khai): `full_name`, `email`, `topic` (`order`, `product`, `warranty`, `feedback`, `other`), `order_code` tùy chọn, `content` 10–2.000 ký tự. 202 kèm `id`; 422 theo trường; 429 `RATE_LIMITED` quá 5 lần một phút theo địa chỉ IP. Máy chủ gửi email tới cửa hàng, đặt Reply-To là email người gửi, không hiện mã đơn có tồn tại hay không.
- **Cần thống nhất:** báo cáo ghi Giai đoạn 1 chưa gửi email (UC19, Bảng 8.2). Backend chưa có máy chủ gửi thư thì lưu vào bảng `contact_messages` trước.
- Hotline, Zalo, email là thông tin mô phỏng, công bố ở trang Điều khoản (mục 4.1.4). Chân trang cũng hiện hotline và Zalo; số chỉ hiện dạng chữ, không bấm gọi được.

### BS-48: Sản phẩm đã lưu [Nhỏ]
- Trái tim trên thẻ sản phẩm và MH-02, trang `/saved`. Lưu ở trình duyệt, không cần đăng nhập, không gửi về máy chủ nên không phải cá nhân hóa theo lịch sử (ngoài phạm vi, mục 1.3).
- **Đề xuất ghi:** một dòng vào Bảng 5.52. Muốn đồng bộ giữa các máy thì thêm `GET, PUT, DELETE /me/saved/{product_id}` sau này.

### BS-49: Màn so sánh sản phẩm [Nên có]
- C5 / UC05 nằm trong mục tiêu 1.2, xếp Giai đoạn 2, chưa có mã màn ở Bảng 5.52 và `GET /compare` ở Bảng C.1 còn để trống.
- Code đã làm `/compare?ids=12,8,1`, tối đa ba máy: mười khía cạnh (điểm đã làm mịn, tỉ lệ khen, số lượt nhắc), đánh dấu máy cao nhất khi có từ hai máy đủ dữ liệu và không bằng điểm, dưới 8 lượt không đem ra so; giá, sao, tồn kho; thông số, có thể chỉ hiện chỗ khác nhau.
- **Đề xuất:** đặc tả UC05 theo cách trên; hoặc bỏ `GET /compare` vì `GET /products/{id}` và `/aspects` đã đủ, hoặc để `GET /compare?ids=` trả gộp hai phần cho ba máy để giảm số lời gọi.

### BS-50: Chi tiết giao diện thêm ở khu mua sắm [Nhỏ]
- Ghi vào 5.3.8 và Bảng 5.52: ô tìm kiếm có gợi ý (năm máy, từ khóa vừa tìm, nhu cầu); bộ lọc gọn dính dưới thanh đầu trang (MH-01); thanh mua dính đáy và xem ảnh lớn (MH-02); thanh điều hướng dưới trên điện thoại, ẩn ở MH-07, MH-08.
- Không cần API mới; gợi ý tìm kiếm dùng `GET /products?q=&size=5`.

### BS-51: Biểu đồ mười khía cạnh ở MH-02 [Nhỏ]
- Bảng 5.52 chỉ ghi "biểu đồ mười khía cạnh kèm số lượt nhắc". Code giờ có thêm phần đọc kỹ khía cạnh đang chọn: vòng tỉ lệ khen, số lượt khen, trung tính, chê, hai câu đánh giá mới nhất. Chưa chọn thì máy tính đọc Đánh giá chung; màn hẹp hơn 1.024px thì phần này mở dưới hàng vừa bấm.
- **Đề xuất ghi:** UC03 thêm bước "hệ thống trích một đánh giá khen và một đánh giá chê mới nhất của khía cạnh"; bấm số lượt khen, trung tính hoặc chê thì danh sách lọc đúng cực đó.
- **Đoạn cần sửa ở 5.3.8:** nguyên tắc "Mọi con số truy vết được" ghi bấm vào khía cạnh thì dẫn tới các đánh giá. Giờ bấm khía cạnh thì hiện phần đọc kỹ và lọc sẵn danh sách bên dưới; bấm số lượt hoặc nút "Xem mọi đánh giá" mới cuộn xuống danh sách.
- **Màu của tỉ lệ khen (MH-02 và ngăn xem nhanh trên thẻ), ghi vào 5.3.8 hoặc Bảng D.1:** khen từ 70% là xanh; lượt chê nhiều hơn lượt khen là cam; còn lại màu chữ thường. Tỉ lệ khen thấp vì nhiều lượt trung tính không tô màu chê.
- Không cần API mới: trích bằng `GET /products/{id}/reviews?aspect=&polarity=&size=2`. Tổng số đánh giá trả về theo khía cạnh và cực cần khớp `n_pos`, `n_neu`, `n_neg` của `/aspects`, nếu lệch thì con số và danh sách không khớp nhau.

### BS-52: Ba trang mới và các chức năng Giai đoạn 2 đã dựng giao diện [Nên có]
- **Ba trang mới:** `/contact` (BS-47), `/saved` (BS-48), `/compare` (BS-49) chưa có trong sitemap. Cần thêm vào:
  - 5.3.2 và Hình 5.9: hiện chỉ có sáu khu và trang Điều khoản sử dụng.
  - 5.3.8, đoạn đầu: "Hai mươi ba màn hình … cùng trang tĩnh Điều khoản sử dụng".
  - Phụ lục D: ảnh của ba trang này.
- **Chức năng Giai đoạn 2 đã dựng trên mock:** C5 / UC05 so sánh (BS-49), B3 / UC17 hàng đợi sàng lọc (BS-43), phần hiển thị phản hồi dịch vụ của A3 (BS-44). Báo cáo vẫn xếp cả ba vào Giai đoạn 2 ở 4.4, 5.1.1 (QT-02), 5.1.3, 5.3.2, 5.3.8 và Bảng 8.2.
- **Đề xuất, chọn một:**
  - (a) Giữ Giai đoạn 2, thêm câu "giao diện đã dựng trên dữ liệu giả lập, phần máy chủ thực hiện ở Giai đoạn 2".
  - (b) Chuyển UC05 sang Giai đoạn 1, vì `GET /products/{id}` và `/aspects` đã đủ; sửa số chức năng ở 4.4, danh sách use case ở 5.1.3, câu "UC05 và UC09 sẽ được đặc tả" ở Phụ lục B và Bảng 8.2. UC17 và A3 giữ như (a), vì cần điểm cuối mới.
- **Frontend đang làm:** bật hai cờ `PHASE2.compare` và `PHASE2.moderation`; tắt cờ thì mọi lối vào tự ẩn.

### BS-53: Dữ liệu lưu trên trình duyệt và dữ liệu gửi ở trang Liên hệ [Nên có]
- Mục 4.1.4 ghi tiêu chí ưu tiên phải xin đồng ý trước khi lưu, không đồng ý thì chỉ giữ trong phiên. Phần làm thêm lưu ở trình duyệt (localStorage), còn lại sau khi đóng trang:

| Dữ liệu | Giới hạn | Dùng để |
|---|---|---|
| Sản phẩm đã lưu | 50 máy | Trang `/saved` |
| Máy đang so sánh | 3 máy | Trang `/compare` |
| Từ khóa vừa tìm | 5 từ khóa | Gợi ý ở ô tìm kiếm |

- **Đề xuất ghi vào 4.1.4:** ba loại này người dùng tự tạo, chỉ nằm trên máy của họ, không gửi về máy chủ và không dùng để xếp hạng, nên khác với tiêu chí ưu tiên của UC09. Người dùng tự xóa được.
- **Đề xuất ghi vào 4.1.4:** họ tên, email, nội dung gửi ở trang Liên hệ là dữ liệu cá nhân, chỉ dùng để trả lời; cần nêu thời hạn lưu và ai xem được.
- **Frontend đang làm:** trang Điều khoản đã nêu dữ liệu của trang Liên hệ, chưa nêu ba loại lưu trên trình duyệt.

### BS-54: Chính sách bán hàng và nguồn ảnh sản phẩm trên giao diện [Nhỏ]
- MH-01, MH-02 và trang Điều khoản hiện bốn cam kết theo board: hàng chính hãng (đủ hộp, có hóa đơn), bảo hành 12 tháng, đổi trả 7 ngày nếu lỗi nhà sản xuất, giao hàng toàn quốc được kiểm tra trước khi nhận. Báo cáo chỉ nhắc CSKH hướng dẫn bảo hành và đổi trả khi xử lý khiếu nại (QT-05), không nêu thời hạn hay điều kiện, và mục 1.3 đặt hóa đơn điện tử ra ngoài phạm vi.
- **Đề xuất:** ghi bốn cam kết là chính sách mô phỏng vào 4.1.4 hoặc 5.3.8, hoặc bỏ khỏi giao diện. Đổi trả chưa có use case nào xử lý.
- Ảnh thật của 23 máy lấy từ trang của hãng và CellphoneS, nguồn từng ảnh ở [`docs/ANH-SAN-PHAM.md`](../ANH-SAN-PHAM.md). **Đề xuất ghi vào 4.1.4:** ảnh thuộc về hãng và nguồn công bố, chỉ dùng minh họa trong đồ án. Ảnh màn hình ở Phụ lục D cần ghi nguồn; ảnh từ CellphoneS chưa xin phép.

### BS-55: Test case cho phần làm thêm [Nhỏ]
- Mục 5.3.9 dừng ở TC-59. Ngoài test case của Mua ngay (BS-45), các phần sau đã có test tự động ở frontend nhưng chưa có trong báo cáo. **Đề xuất thêm từ TC-60:**

| Phần | Cần kiểm | Test hiện có |
|---|---|---|
| MH-19, UC17 | Ba trạng thái, hai người cùng nhận một mục, quá hạn 1 tiếng, bốn thao tác | `src/api/api.moderation.test.ts`, `src/pages/cs/moderation.test.tsx` |
| Phản hồi dịch vụ | Không lẫn vào đánh giá sản phẩm, lọc theo loại | `src/pages/shop/ProductDetailPage.test.tsx` |
| So sánh, UC05 | Tối đa ba máy, dưới 8 lượt không đem so, bằng điểm không đánh dấu | `src/pages/shop/compare.test.tsx` |
| Liên hệ | 422 theo trường, 429 khi gửi quá nhiều | `src/pages/shop/contact.test.tsx` |
| Sản phẩm đã lưu | Lưu, bỏ lưu, mới lưu đứng đầu, máy không còn trong danh mục tự bỏ | `src/pages/shop/saved.test.tsx` |
| Sắp xếp theo cột | Hai chiều, giá trị trống ở cuối | `src/lib/sort.test.ts`, `src/pages/category/category.test.tsx` |
| Biểu đồ khía cạnh | Câu trích đúng cực, dưới 8 lượt không có tỉ lệ, chưa ai nhắc thì không mở danh sách rỗng | `src/pages/shop/ProductDetailPage.test.tsx`, `src/lib/praise.test.ts` |

## Chỗ báo cáo tự đánh dấu chưa xong

Liệt kê để tiện theo dõi; các mục này không ảnh hưởng tới việc dựng frontend.

- **Phần đầu:**
  - Tóm tắt báo cáo và Abstract: còn `[CẦN BỔ SUNG]`.
  - Mục lục vẫn trống. Danh mục hình và danh mục bảng đã hết lỗi "Content not found".
- **Chương 5:**
  - 5.2.6: danh sách sản phẩm Nhóm B (số lượng, hãng, bậc `review_weight`) và từ khóa hãng.
  - 5.3.8: thay chỉ số mô hình minh họa ở MH-22, MH-23 bằng kết quả thật trước khi chụp ảnh.
- **Chương 6:**
  - 6.1: quá trình hiện thực từng chức năng kèm ảnh chụp; tốc độ học đã chọn và kết quả thử nghiệm bỏ bớt.
  - 6.2: kết quả các test case ở 5.3.9.
  - 6.3: kết chương.
  - Phía frontend đã có test tự động cho TC-01 → TC-59 trên mock (trừ các TC thuộc mô hình và batch), các luồng mới của bản 22:30 và UC17 (MH-19). Có thể dùng làm số liệu sau khi chạy lại với backend thật.
- **Chương 7:**
  - 7.1: đánh giá frontend (khả năng sử dụng, tương thích đa thiết bị, NF-06, kích thước gói JavaScript).
  - 7.2: kiểm thử tải backend.
  - 7.3.2, 7.3.4: thực hiện và báo cáo kết quả thí nghiệm.
  - 7.3.5: phân tích lỗi theo nhóm.
  - 7.4: bảng đối chiếu yêu cầu.
  - 7.5: kết chương.
- **Chương 8:** 8.1, kết quả đạt được.
- **Phụ lục:**
  - Phụ lục D: chèn ảnh 23 màn. Nên chụp sau khi board sửa xong các chỗ ở `docs/DESIGN-SYNC.md`.
  - Phụ lục F: còn các ô `[Tên thành viên]`.
- **Tài liệu tham khảo:** còn 25 mục có ký hiệu (\*): [5], [6], [10]–[14], [19]–[22], [28], [32]–[35], [39], [41], [43], [58], [61]–[65]. Nên rà lại trước khi nộp, ví dụ [5] còn thiếu tên hội nghị và số trang. Mục mới [66] (Minitab, PSI) không có ký hiệu này.
