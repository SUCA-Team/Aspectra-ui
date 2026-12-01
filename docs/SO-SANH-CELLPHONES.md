# So sánh với CellphoneS

Khảo sát ngày 01/12/2026, để chọn tính năng nên thêm vào Aspectra.

**Đã xem:** trang chủ, trang danh mục điện thoại, trang sản phẩm Samsung Galaxy S26 (máy tính và điện thoại), ô tìm kiếm, nút Liên hệ, So sánh, thông số, phóng to ảnh, chọn tỉnh thành, chân trang.
**Chưa xem:** giỏ hàng, đặt hàng, trang tài khoản (phải thêm hàng hoặc đăng nhập) và các trang kết quả lọc, tìm kiếm (robots.txt của họ không cho duyệt tự động).

Ba nhóm dưới đây xếp theo việc nên làm trước. Công sức: **Nhỏ** là một component, **Vừa** là một phần màn hình kèm test, **Lớn** là màn hình mới hoặc có nghiệp vụ mới.

## A. Làm được ngay, không cần đổi API

Dấu ✓ là đã làm (01/12/2026). Cột "Aspectra hiện tại" ghi theo lúc khảo sát.

| # | CellphoneS có | Aspectra hiện tại | Đề xuất | Công sức |
|---|---|---|---|---|
| A1 ✓ | So sánh tối đa ba máy: thanh chọn máy dính đáy, nút So sánh trên trang sản phẩm | Chưa có. Báo cáo có C5 / UC05 (Giai đoạn 2), là một mục tiêu ở 1.2 | **Nên làm đầu tiên.** So sánh theo mười khía cạnh kèm số lượt nhắc, giá, thông số. CellphoneS chỉ so thông số, còn Aspectra so được điều người mua nói. Tạm dùng `GET /products/{id}` và `/aspects`; sau này đổi sang `GET /compare` | Lớn |
| A2 ✓ | Ô tìm kiếm gợi ý khi gõ (từ khóa, sản phẩm kèm ảnh và giá); chưa gõ thì hiện xu hướng | Phải bấm Tìm mới có kết quả | Gợi ý năm máy khi gõ bằng `GET /products?q=`; chưa gõ thì hiện nhu cầu (pin bền, chụp đẹp…) và tìm kiếm gần đây | Vừa |
| A3 ✓ | Thanh mua dính đáy trên trang sản phẩm, hiện khi cuộn qua nút mua | Phải cuộn lên lại để mua | Thanh gồm ảnh, tên, giá, Mua ngay, Thêm vào giỏ | Nhỏ |
| A4 ✓ | Bộ lọc dính theo khi cuộn trang danh mục | Cuộn xuống là mất bộ lọc | Dính hàng lọc và sắp xếp dưới thanh đầu trang | Nhỏ |
| A5 ✓ | Phóng to ảnh toàn màn hình: chuyển ảnh, zoom, đếm số ảnh | Chỉ đổi ảnh bằng hình nhỏ | Khung xem ảnh lớn, phím mũi tên, vuốt, Esc | Vừa |
| A6 ✓ | Yêu thích (trái tim trên thẻ và trang sản phẩm) | Chưa có | Lưu trên máy người dùng, có trang "Đã lưu"; sau này đồng bộ theo tài khoản | Vừa |
| A7 ✓ | Điện thoại: thanh điều hướng dưới (Trang chủ, Danh mục, Cửa hàng, Thông báo, Tài khoản) | Menu chỉ ở đầu trang | Thanh dưới: Trang chủ, Danh mục, Gợi ý, Giỏ hàng, Tài khoản | Vừa |
| A8 | Thông số đầy đủ mở ở khung bên, chia nhóm (màn hình, camera, pin…) | Một bảng ngắn | Chỉ đáng làm khi dữ liệu thông số đầy đủ hơn | Nhỏ |
| A9 | Dải cam kết và hotline ở trên cùng mọi trang | Cam kết chỉ ở trang chủ và trang sản phẩm | Dải mỏng trên cùng: chính hãng, bảo hành 12 tháng, đổi trả 7 ngày, giao toàn quốc | Nhỏ |
| A10 | Chân trang có tổng đài, phương thức thanh toán, mạng xã hội | Chưa có | Đã có hotline, Zalo, liên kết gửi email (01/12). Còn phương thức thanh toán: COD, trực tuyến | Nhỏ |
| A11 | Sản phẩm tương tự có tab | Chỉ "cùng tầm giá" | Thêm tab "Khen cùng khía cạnh" và "Vừa xem" (lưu trên máy người dùng) | Vừa |

## B. Đáng làm nhưng cần backend

| # | CellphoneS có | Aspectra hiện tại | Đề xuất | Cần API | Công sức |
|---|---|---|---|---|---|
| B1 | Lọc theo nhu cầu, chip, RAM, bộ nhớ, màn hình, tần số quét, NFC, sẵn hàng | Lọc hãng và giá | **Lọc theo khía cạnh được khen**, ví dụ "pin khen từ 80%". Đây là bản khác biệt của Aspectra so với lọc nhu cầu gắn tay. Kèm lọc còn hàng | `GET /products` thêm `aspect`, `min_praise`, `in_stock` | Vừa |
| B2 | Phân bố 5 → 1 sao, lọc đánh giá theo sao, có hình, đã mua | Chỉ có điểm trung bình, lọc theo khía cạnh và cực | Thêm biểu đồ sao và lọc theo sao, đã mua hàng | `star_counts`; tham số `star`, `source` | Vừa |
| B3 | Hỏi đáp dưới sản phẩm, quản trị viên trả lời | Chưa có | Người mua hỏi, CSKH trả lời; ghép với MH-20 (yêu cầu hỗ trợ) để dùng chung hàng xử lý | Bảng câu hỏi và trả lời | Lớn |
| B4 | Chat với nhân viên, Zalo | Email và các trang trợ giúp | Làm MH-14 và MH-20 (Giai đoạn 2) trước; chat trực tiếp để sau | Đã có trong báo cáo (UC11, UC18) | Lớn |
| B5 | Nhãn thông số trên thẻ: màn hình, RAM, bộ nhớ | Chưa có | Hai đến ba nhãn dưới giá | `GET /products` trả thêm vài thông số chính | Nhỏ |
| B6 | Chọn phiên bản, màu ngay trên trang sản phẩm | Mỗi phiên bản là một sản phẩm riêng | Nhóm các phiên bản cùng dòng máy | Đổi lược đồ: bảng dòng máy và phiên bản | Lớn |
| B7 | Ảnh trong đánh giá | Chỉ có chữ | Tải ảnh khi viết đánh giá | Điểm cuối tải tệp | Lớn |
| B8 | Trang tài khoản, thông báo | Đơn hàng của tôi | Sổ địa chỉ, đổi mật khẩu (BS-30), thông báo trạng thái đơn | Nhiều điểm cuối mới | Lớn |

## C. Không nên làm

Báo cáo đã loại khỏi phạm vi (mục 1.3), hoặc không có dữ liệu thật để chống lưng:

- Mã giảm giá, deal sốc, trả góp, thu cũ đổi mới, hạng thành viên, ưu đãi sinh viên, mua kèm giá sốc, gói bảo hành. Giá gạch và phần trăm giảm cũng vậy: không có giá gốc thật thì thành khuyến mãi ảo.
- Cửa hàng gần bạn, tồn kho theo chi nhánh, giao hai giờ (báo cáo loại nhiều kho và đơn vị vận chuyển).
- Ứng dụng di động, hóa đơn điện tử, hoàn thuế.
- Bài viết dài trên trang danh mục và trang sản phẩm (phục vụ SEO, ngoài phạm vi).
- Tra cứu đơn không cần đăng nhập: đơn của Aspectra chỉ chủ đơn xem được (NF-04).
- Quảng cáo nổi, thông báo tải ứng dụng, cửa sổ xin cookie: không dùng cookie theo dõi thì không cần.

## Aspectra đang hơn ở đâu

| Nội dung | CellphoneS | Aspectra |
|---|---|---|
| Đánh giá theo trải nghiệm | Người viết tự chấm ba mục (hiệu năng, pin, camera). Máy vừa xem chỉ có một lượt chấm | Tự trích mười khía cạnh từ nội dung, luôn kèm số lượt nhắc, dưới 8 lượt thì báo chưa đủ dữ liệu |
| Gợi ý theo nhu cầu | Danh sách gắn nhãn sẵn (chơi game, pin trâu) | Xếp hạng theo điểm thật, có câu giải thích |
| Xem nhanh trên thẻ | Giá, khuyến mãi | Tỉ lệ khen từng khía cạnh, điểm hay bị chê |
| Người viết đánh giá | Hiện tên, không bắt buộc đã mua | Ẩn danh, chỉ người đã nhận hàng |
| Bình luận về dịch vụ | Lẫn trong đánh giá sản phẩm | Mục riêng, không tính vào điểm máy |

Bảng này dùng được khi trình bày trước giảng viên: CellphoneS cũng có đánh giá theo trải nghiệm, nên điểm mới của đề tài là trích tự động từ chữ và luôn kèm cỡ mẫu.

## Đề xuất thứ tự

A1 → A7 đã làm xong ngày 01/12/2026. Còn lại, theo thứ tự nên làm:

1. **B1, B2** khi bắt đầu nối backend: chỉ thêm tham số, không đổi lược đồ.
2. **A10, A11, A9**: phần nhỏ còn lại của khu mua sắm.
3. **B4** (MH-14, MH-20) rồi **B3**: dùng chung hàng xử lý của CSKH.
