# Đối chiếu thiết kế và báo cáo

So sánh board thiết kế `docs/design/aspectra-ui-board.html` (bản chỉnh 24/11) với báo cáo bản in lúc 22:30 ngày 24/11, gồm mục 5.3.8, Bảng 5.52, Bảng D.1 và Phụ lục D.

**Nguyên tắc đã chốt (24/11): báo cáo là nguồn chuẩn.** Báo cáo và board lệch nhau thì code làm theo báo cáo, còn board là bên phải sửa. Các mục dưới đây là chỗ board cần sửa trước khi chụp ảnh cho Phụ lục D.

**Ngoại lệ từ 30/11: theme "Sao vàng".** Giảng viên góp ý giao diện nhạt, nhóm chọn bộ màu xanh lam dịu và vàng sao. Code đi trước báo cáo ở phần màu và trang chủ; báo cáo cần sửa theo BS-38, BS-39.

**Từ 02/12/2026 báo cáo gốc là v4.10.9.** Bảng D.1 của v4.10.9 vẫn là bản cũ (Raleway, `#1D4ED8`), chưa theo board như bản 22:30; đề xuất sửa D.1 theo code là BS-39, còn chờ chốt (Q7). Số bảng dưới đây vẫn theo bản 22:30: 5.52 nay là 5.57.

Chỗ báo cáo còn thiếu (API, mã lỗi, màn hình) nằm ở `THAY_DOI_CAN_DUA_VAO_BAO_CAO.md` của repo `Aspectra-ui-context` (`docs/context/Aspectra-ui-context`).

## Phần đã khớp

Bản 22:30 sửa mục 5.3.8 và Bảng D.1 theo board, nên phần lớn ngôn ngữ thiết kế đã thống nhất:

- **Kiểu chữ:** Be Vietnam Pro 400–700, chữ số thẳng hàng, nội dung 14 px.
- **Kích thước:** tiêu đề trang 20–26 px; nút và ô nhập bo góc 8 px, nút cao 40 px.
- **Khu mua sắm:**
  - Thanh đầu trang gồm logo, nút Danh mục, ô tìm kiếm, Gợi ý, Giỏ hàng, Tài khoản; bên dưới là hàng danh mục hãng.
  - Chân trang đầy đủ, khung nội dung 1.200 px.
  - Lưới danh mục 5 cột, 20 sản phẩm mỗi trang, phân trang theo số.
  - Giá màu đỏ `#D92D20`.
- **Màu sắc:** khớp D.1 gồm màu chủ đạo, chữ, nền, sidebar quản trị, ba màu cảm xúc. Kiểu "chưa đủ dữ liệu" dùng viền nét đứt và nền sọc chéo.
- **Ghi chú giả lập:** chân trang có một dòng nhắc thanh toán trực tuyến là giả lập. MH-08 mang nhãn môi trường giả lập, mã QR minh họa, hai nút "Thanh toán thành công" và "Thanh toán thất bại".
- **Danh sách màn:** đủ 23 màn MH-01 → MH-23, cùng tên và cùng phân vai.
- **Khu quản trị:** dùng chung một bố cục, menu chỉ hiện mục của vai trò kèm số đang chờ. MH-15 tách bản GĐ1 và GĐ2. MH-23 có hai điểm duyệt và bước xác nhận đã kiểm mẫu.

## A. Ngôn ngữ thiết kế còn lệch Bảng D.1

| Thông số | Báo cáo (D.1, "mọi màn hình") | Board hiện tại | Code đang dùng |
|---|---|---|---|
| Chip lọc, nhãn | Bo tròn hoàn toàn | Chip bo 8 px, nhãn bo 4 px | Bo tròn hoàn toàn |
| Ô nhập | Bo 8 px | Bo 6 px | 8 px |
| Vùng chạm trên điện thoại | Tối thiểu 44 × 44 px | Board chỉ vẽ khổ máy tính | Dưới 768 px: nút, ô nhập, chip, phân trang cao 44 px |
| Khu quản trị: cỡ chữ | Nội dung 14 px, tiêu đề 20–26 px | Nội dung 16 px, tiêu đề 30 px | 14 px, tiêu đề 22 px |
| Khu quản trị: nút, ô nhập | Cao 40 px, bo 8 px | Cao 44 px, bo 10 px; thẻ bo 14 px | Theo D.1 |
| Màu trung tính | `#CBD5E1` | MH-02 dùng `#CBD5E1`, MH-04 dùng `#94A3B8` | `#CBD5E1` |

Mọi giá trị nằm ở `src/styles/index.css`. Nếu nhóm đổi Bảng D.1 thì chỉ cần sửa token ở đó.

### Màu của theme Sao vàng so với Bảng D.1

| Thông số | Bảng D.1 | Theme Sao vàng (code) |
|---|---|---|
| Màu chủ đạo | `#1D4ED8` | `#2B569B`, đậm hơn khi rê chuột `#1F4380` |
| Màu nhấn | Chưa có | Vàng sao `#FFDB78`, viền `#EEBD45`, nền nhạt `#FFF5D8`, chữ trên vàng `#3D2F08` |
| Màu chữ chính, chữ phụ | `#0B2A6F`; `#3D4B6B`, `#5B6785` | `#1B3565`; `#45526D`, `#5C6882` |
| Nền trang, viền | `#F5F8FF`, `#DCE6FA` | `#F7F9FC`, `#E1E8F2` |
| Thanh lọc, mục đang chọn | Xanh dương | Vàng sao |
| Nút mua, đặt hàng, thanh toán | Xanh dương | Vàng sao; các nút khác giữ xanh |
| Khu quản trị | `#0F1E3D`, đang chọn `#1A2E57`, vạch `#60A5FA` | `#264B88`, đang chọn `#34609F`, vạch `#FFDB78` |
| Tiêu đề banner trang chủ | Tối đa 26 px | Tối đa 40 px, chỉ ở banner |

Giữ nguyên theo D.1: phông Be Vietnam Pro, bo góc, cỡ nút và vùng chạm, khung 1.200 px, lưới 5 cột, giá đỏ `#D92D20`, ba màu khen, chê, trung tính và kiểu "chưa đủ dữ liệu".

## B. Nội dung từng màn hình

| Màn | Báo cáo yêu cầu | Board hiện tại |
|---|---|---|
| Thẻ sản phẩm | Ảnh, tên, giá, số sao, số đánh giá (Bảng 5.52). | Không có phần xem nhanh. Code (30/11): dừng chuột 1 giây thì kéo ra ngăn rộng bằng thẻ, tỉ lệ khen từng khía cạnh xếp cao xuống thấp kèm số lượt nhắc; màn cảm ứng có nút "Điểm khía cạnh". |
| Khu mua sắm | Chưa có trang liên hệ, đã lưu, so sánh. | Chưa vẽ. Code (01/12): `/contact` (BS-47), `/saved` (BS-48), `/compare` (UC05, BS-49). |
| MH-01, MH-02, thanh đầu trang | Ô tìm kiếm, bộ lọc, nút mua. | Chưa vẽ phần dính. Code (01/12): gợi ý tìm kiếm, bộ lọc dính, thanh mua dính đáy, xem ảnh lớn, thanh điều hướng dưới trên điện thoại (BS-50). |
| Khu mua sắm | Khung trang gồm đầu trang, danh mục, chân trang (mục 5.3.8). | Không có nút nổi. Code (01/12): nút Liên hệ và Lên đầu ở góc phải dưới; hàng cuối chân trang dồn trái để không bị che (BS-46). |
| Mọi danh sách | Phân trang 20 sản phẩm ở MH-01; `size` tối đa 50. | Phân trang không cho đổi số dòng. Code (30/11): chọn số dòng mỗi trang (10, 20, 50; MH-03 là 5, 10, 20). |
| MH-12, MH-15 → MH-18, MH-21 → MH-23 | Chỉ MH-12 có sắp xếp theo thời gian chờ. | Tiêu đề cột không bấm được. Code (30/11): bấm tiêu đề cột hoặc dùng ô "Sắp xếp" để xếp hai chiều theo mọi cột (BS-42). |
| Chân trang | Một dòng nhắc thanh toán trực tuyến là giả lập (mục 5.3.8). | "Sản phẩm học thuật, thanh toán trực tuyến là giả lập." Phần "Sản phẩm học thuật" là ghi chú trình diễn, nằm ngoài ngoại lệ duy nhất. |
| MH-02 | Không hiện tên người viết; đánh giá của người mua trên hệ thống có nhãn **Đã mua hàng** (Bảng 5.52). | Hiện tên viết tắt, ví dụ "Trần Minh K."; nhãn ghi "✓ Đã mua tại Aspectra". |
| MH-02 | Biểu đồ mười khía cạnh kèm số lượt nhắc (Bảng 5.52). | Mười thanh ngang cùng kiểu, số lượt ghi một cột. Code (01/12): mỗi khía cạnh có biểu tượng, tỉ lệ khen lớn, số lượt ở hai đầu thanh; bên phải là tấm kính đọc kỹ khía cạnh đang chọn, kèm câu đánh giá thật (BS-51). Màu khen, chê, trung tính và kiểu chưa đủ dữ liệu giữ theo D.1. |
| MH-02 | Bảng 5.8: phản hồi về người bán, vận chuyển, nền tảng hiển thị ở mục riêng. | Chưa vẽ. Code (30/11): mục "Phản hồi về dịch vụ" dưới danh sách đánh giá (BS-44). |
| MH-03 | Câu giải thích "được xếp cao vì …" (UC04 bước 6); khía cạnh dưới 8 lượt nhắc nêu chưa đủ dữ liệu (luồng 6a). | Mọi hạng ghi "Xếp hạng như vậy vì …". Code (chốt 29/11): ba hạng đầu ghi "Được xếp cao vì …", hạng sau giữ câu của board, thêm câu chưa đủ dữ liệu. |
| MH-03 | Không quy định mức giá. | Ba mức chồng nhau (dưới 4, 4–7, dưới 9 triệu). Code dùng bốn mức của MH-01, có nút **Áp dụng khoảng giá** và báo lỗi tại ô. |
| Thanh đầu trang | "nút Danh mục" (mục 5.3.8), chưa tả nội dung. | Board: nút dẫn về trang chủ. Code: menu theo ngành hàng gồm hãng, mức giá, nhu cầu, khám phá, máy mới về; thêm ngành hàng bằng cấu hình (BS-41). |
| MH-01 | Không quy định kệ gợi ý. | Chưa vẽ. Code (30/11): "Gợi ý theo túi tiền" lăn chuột để lướt ngang, có nút hai bên. |
| MH-04, MH-05 | Không quy định hình minh họa. | Banner và khối giới thiệu nền một màu; thẻ "Galaxy A70" dùng số minh họa. Code (30/11): tấm kính trên nền vàng có chiều sâu; MH-05 lấy máy và số liệu thật từ `GET /recommendations`. |
| MH-04 | τ = 0,80; Phụ lục D dùng đúng giá trị này. | Dữ liệu mẫu dùng τ = 70%. |
| MH-06 | Đánh dấu dòng *hết hàng hoặc ngừng bán*. | Chỉ vẽ dòng hết hàng. |
| MH-07 | `POST /orders` nhận họ tên, số điện thoại, địa chỉ (một chuỗi), ghi chú, phương thức thanh toán. | Có thêm danh xưng Anh/Chị, email, chọn phường/xã từ danh sách, "Lưu địa chỉ cho lần sau". Code bỏ các ô không có trong API; phường/xã nhập dạng chữ rồi ghép thành địa chỉ. |
| MH-07 | UC25 đặt cả giỏ; chưa có Mua ngay. | Mua ngay dẫn tới trang đặt hàng chung. Code (30/11): `/checkout?buy=…` chỉ đặt sản phẩm được chọn, bước đầu ghi "Chọn sản phẩm", có dòng nhắc giỏ hàng giữ nguyên (BS-45). |
| MH-07 | Chỉ chân trang và MH-08 được ghi giả lập (mục 5.3.8). | Phương thức thanh toán trực tuyến gắn nhãn "Giả lập" và câu "Ở đồ án đây là cổng giả lập, không trừ tiền thật". |
| MH-08 | Rời trang thì đơn giữ trạng thái chờ thanh toán, không có thời hạn (UC26 luồng 7b). | "Giữ hàng đến 22:56 (15 phút)". |
| MH-09 | GĐ1 chưa có chức năng gửi email (UC19, Bảng 8.2). | "Chúng tôi sẽ xác nhận đơn … và gửi thông báo qua email." Code ghi "theo dõi trạng thái ở Đơn hàng của tôi". |
| MH-10 | `order_status` có 6 giá trị. | Tab lọc thiếu "Chờ thanh toán" và "Đã xác nhận". |
| MH-11 | Đánh giá hiển thị không kèm thông tin định danh người viết (mục 4.1.4). | Dòng chú thích "Đánh giá hiển thị công khai với tên viết tắt của bạn (Minh N.)". |
| MH-13 | Nút **Đánh dấu đã hoàn tiền** kèm ghi chú cho đơn cần hoàn tiền (UC28 luồng 3b). | Chưa có. |
| MH-15 | Thẻ chỉ số: số đánh giá, số sản phẩm, tỉ lệ chê chung (Bảng 5.52). | Thẻ "tỉ lệ khen chung", "ô chưa đủ dữ liệu"; dòng "Số liệu cập nhật lúc …" và "So với lần cập nhật trước" không có trong `GET /dashboard/aspects`. |
| MH-16 | Trạng thái "Không có sản phẩm khớp bộ lọc". | Chưa vẽ. |
| MH-17 | `images` là danh sách đường dẫn (Bảng C.1). | Nút "Tải ảnh" — chưa có điểm cuối tải tệp. Code nhập đường dẫn ảnh. |
| MH-18 | Mở **tóm tắt đơn** ngay trên trang (mã đơn, trạng thái, ngày giao, thanh toán), không gồm thông tin nhận hàng; đánh giá UIT-ViSFD không có liên kết (UC16). | Liên kết dẫn sang MH-13 thuộc khu bán hàng. |
| MH-18 | `GET /reviews/search` không có tham số sắp xếp. | Ô "Sắp xếp" (mới nhất, độ tin cậy thấp trước, số sao thấp trước). Code (30/11): có ô sắp xếp hai chiều theo ngày viết, số sao, độ tin cậy, sản phẩm, nguồn; cần API thêm tham số (BS-42). |
| MH-18 | UC16 bước 4: chuyển nhãn sang rà soát (UC17). | Chưa vẽ. Code (30/11): nút "Chuyển vào hàng đợi" kèm lý do, chỉ CSKH thấy; đánh giá đã ở hàng đợi thì hiện trạng thái và liên kết. |
| MH-19 | Ba nhóm, bốn thao tác; chưa có trạng thái đang xử lý. | Ba tab theo nhóm, xử lý ngay không cần nhận. Code (30/11): ba trạng thái cần xử lý, đang xử lý, đã xử lý làm tab chính, nhóm thành bộ lọc; phải nhận rồi mới xử lý; có trả lại, nhận thay, lịch sử (BS-43). |
| MH-21 | Tạo tài khoản nhân viên **với mật khẩu ban đầu**; lời mời qua email là GĐ2 (UC19). | Nút "Tạo và gửi lời mời". |
| MH-21 | `GET /admin/users` lọc theo một vai trò, chưa có tìm kiếm. | Ô tìm theo tên hoặc email, tab "Nhân viên" gộp bốn vai trò. Code bỏ hai phần này. |
| MH-22 | τ = 0,80; chỉ số ngoài ngưỡng được đánh dấu; số nhãn đã hiệu chỉnh so với **mốc 400** (QT-04). | Ghi τ = 0,70; chưa vẽ trạng thái đánh dấu; chưa có mốc 400. |
| MH-22 | `GET /admin/models` trả chỉ số, tham số, C, số nhãn đã hiệu chỉnh. | Cột "Dữ liệu huấn luyện", thẻ "Đánh giá mới chờ phân tích"; mốc ghi "412 / 500". |
| MH-23 | **Đặt lịch** chạy hằng ngày: bật, tắt hoặc đổi giờ (UC21). | Chỉ hiển thị dòng "Lịch tự động: 02:00 hằng ngày", chưa có thao tác bật, tắt, đổi giờ. |
| MH-23 | `GET /admin/runs` không trả người duyệt. | Cột "Người duyệt" trong lịch sử lượt chạy. Code bỏ cột này; người duyệt xem ở nhật ký thao tác (MH-21). |
| Điều khoản sử dụng | Trang tĩnh dùng chung cho mọi vai trò (Bảng 5.52). | Chưa vẽ. Code đã có ở `/terms`. |

## Cách làm hiện tại

- Mỗi màn trong `src/app/screens.ts` có `designNotes` liệt kê chỗ lệch. Trang placeholder của màn đó hiển thị các ghi chú này.
- Khi board được sửa, chạy lại `npm run design:extract`, xóa ghi chú tương ứng trong `designNotes`, rồi cập nhật tài liệu này.
