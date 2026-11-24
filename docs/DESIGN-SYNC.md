# Đối chiếu thiết kế và báo cáo

So sánh board thiết kế `docs/design/aspectra-ui-board.html` (bản chỉnh 24/11) với báo cáo bản cập nhật ngày 24/11, các mục 5.3.8, Bảng 5.52 và Phụ lục D.

**Đã chốt (24/11): làm theo báo cáo trước**, có vấn đề thì sửa sau. Code frontend dùng thông số và nội dung của báo cáo. Các mục dưới đây là chỗ board cần sửa cho khớp với báo cáo.

Chỗ báo cáo còn thiếu (API, mã lỗi, màn hình chưa có) nằm ở file riêng [`docs/report/can-bo-sung-bao-cao.md`](report/can-bo-sung-bao-cao.md), để bổ sung vào báo cáo.

## Phần đã khớp

- Đủ 23 màn MH-01 → MH-23, cùng tên và cùng phân vai. MH-12 và MH-13 thuộc vai trò *Nhân viên bán hàng*, đúng vai trò `sales_staff` của báo cáo.
- Màu sắc trùng Bảng D.1: `#1D4ED8`, `#0B2A6F`, `#3D4B6B`, `#5B6785`, `#F5F8FF`, `#DCE6FA`, sidebar `#0F1E3D` / `#1A2E57` / `#60A5FA`, nền quản trị `#F3F6FC`. Khen dùng `#0F766E`, chê dùng `#F97316` cho thanh và `#9A3412` cho chữ.
- Kiểu "chưa đủ dữ liệu" trên MH-02 dùng viền nét đứt và nền sọc chéo. Ký hiệu ▲ (chê bất thường) và ★ (tốt bất thường) có ở board MH-15 bản Giai đoạn 2.
- Khu quản trị dùng chung một bố cục; menu chỉ hiện mục của vai trò đang đăng nhập và có badge số đang chờ. Tiêu đề trang quản trị 30px.
- Đã có trạng thái rỗng vẽ sẵn ở MH-18, MH-19, MH-20. Bảng tài khoản MH-21 có dòng "Tài khoản của bạn".
- MH-23 có lịch chạy tự động, hai điểm duyệt, bước xác nhận đã kiểm mẫu và lịch sử lượt chạy. MH-15 tách bản GĐ1 (không có cảnh báo) và bản GĐ2.

## A. Ngôn ngữ thiết kế (Bảng D.1)

| Thông số | Báo cáo (D.1) | Board hiện tại | Code đang dùng |
|---|---|---|---|
| Phông chữ | Raleway 400–800 | Be Vietnam Pro, cả 24 màn | Raleway |
| Nội dung | 16–17 px | Khu mua sắm 14 px; khu quản trị 16 px | 16 px |
| Tiêu đề trang chủ, trang tính năng | 48–64 px | 26 px (banner MH-01, MH-04) | 56 px (`.title-display`) |
| Tiêu đề trang tác vụ (giỏ hàng, đặt hàng, đơn hàng, viết đánh giá) | 36–40 px | 20–24 px | 38 px (`.title-page`) |
| Tiêu đề khu quản trị | 30 px | 30 px | 30 px (`.title-staff`) |
| Bo góc nút | 10–12 px | 8 px ở khu mua sắm | 10 px |
| Bo góc thẻ | 14–20 px | 8–12 px ở khu mua sắm | 16 px |
| Chip lọc, nhãn | Bo tròn hoàn toàn | Chip bo 8 px, tag bo 4 px | Bo tròn hoàn toàn |
| Vùng chạm tối thiểu | 44 × 44 px | Nút 40 px, chip 34 px, phân trang 36 px | 44 px |
| Màu trung tính | `#CBD5E1` | MH-02 dùng `#CBD5E1`, MH-04 dùng `#94A3B8` | `#CBD5E1` |

Nếu sau này nhóm đổi ý và giữ Be Vietnam Pro cùng cỡ chữ của board, thì sửa Bảng D.1 trong báo cáo rồi đổi lại token trong `src/styles/index.css`. Mọi giá trị đều nằm ở đó.

## B. Nội dung từng màn hình

| Màn | Báo cáo yêu cầu | Board hiện tại |
|---|---|---|
| Footer mọi màn khu mua sắm | Không đặt ghi chú trình diễn trên màn hình. Tính chất mô phỏng công bố ở trang Điều khoản sử dụng (mục 4.1.4, 5.3.8). | Footer ghi "Sản phẩm học thuật, thanh toán trực tuyến là giả lập." |
| MH-01 | Thẻ sản phẩm có "khía cạnh được khen nhiều". | Thẻ chưa có. |
| MH-02 | Không hiển thị thông tin định danh người viết (mục 4.1.4). | Đánh giá do người mua viết hiện tên viết tắt, ví dụ "Trần Minh K.". |
| MH-04 | τ = 0,80 (mục 5.3.6, Bảng 6.2). | Dữ liệu mẫu dùng τ = 70%. |
| MH-06 | Đánh dấu dòng *hết hàng hoặc ngừng bán*. | Chỉ vẽ dòng hết hàng. |
| MH-08 | Trang như trang quét mã thông thường. Hai nút **Xác nhận đã thanh toán** và **Hủy giao dịch**. | Có dải "MÔI TRƯỜNG GIẢ LẬP…", tiêu đề "(giả lập)", nhãn "Mã QR minh họa". Hai nút ghi "✓ Thanh toán thành công / ✕ Thanh toán thất bại". |
| MH-08 | Rời trang thì đơn giữ trạng thái chờ thanh toán; người mua thanh toán lại hoặc tự hủy (UC26 luồng 7b). Không có thời hạn. | "Giữ hàng đến 22:56 (15 phút)". |
| MH-10 | `order_status` có 6 giá trị: chờ thanh toán, chờ xác nhận, đã xác nhận, đang giao, đã giao, đã hủy. | Tab lọc thiếu "Chờ thanh toán" và "Đã xác nhận". |
| MH-11 | Lúc viết có hàng chip khía cạnh gợi ý nên nhắc tới. | Chỉ có đoạn hướng dẫn bằng chữ. |
| MH-16 | Trạng thái "Không có sản phẩm khớp bộ lọc". | Chưa vẽ. |
| MH-18 | "Mở đơn liên quan" từ một kết quả tra cứu. | Liên kết dẫn sang MH-13, thuộc khu bán hàng, nơi CSKH không có quyền (xem C.2). |
| MH-22 | τ = 0,80; chỉ số ngoài ngưỡng được đánh dấu. | Ghi τ = 0,70; chưa vẽ trạng thái đánh dấu. |

## C. Chỗ báo cáo còn thiếu

Đã chuyển sang [`docs/report/can-bo-sung-bao-cao.md`](report/can-bo-sung-bao-cao.md) (mã BS-01 → BS-27). File đó liệt kê từng chỗ theo mục của báo cáo, kèm đề xuất nội dung để bổ sung.

## Cách làm hiện tại

- Mỗi màn trong `src/app/screens.ts` có `designNotes` liệt kê chỗ lệch. Trang placeholder của màn đó hiển thị các ghi chú này.
- Khi board được sửa, chạy lại `npm run design:extract`, xóa ghi chú tương ứng trong `designNotes`, rồi cập nhật tài liệu này.
