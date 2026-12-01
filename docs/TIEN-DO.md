# Tiến độ frontend

Nhật ký công việc theo ngày, mới nhất ở trên. Mỗi phần việc xong thì commit và ghi vào đây ngay.

**Hiện tại (01/12/2026):** 21/23 màn của báo cáo có giao diện thật, thêm ba trang ngoài báo cáo (Liên hệ, Đã lưu, So sánh). Còn MH-14 và MH-20 (yêu cầu hỗ trợ, Giai đoạn 2) là màn chờ. Mọi thứ chạy trên mock, chưa nối backend; đã đối chiếu với backend, xem [`backend/noi-backend.md`](backend/noi-backend.md). 261 test tự động đều đạt. Nhánh chính: `main`, đã gộp `theme-sao-vang` và đẩy lên [GitHub](https://github.com/AkiChiro/Aspectra-ui).

## Việc đang chờ

| Việc | Chờ ai | Xem ở |
|---|---|---|
| Trả lời Q1 → Q8 và làm BE-01 → BE-28 | Backend (Duy), cả nhóm chốt | [`backend/gui-backend.md`](backend/gui-backend.md) |
| N-01 → N-10: lớp chuyển đổi dữ liệu, mã lỗi, danh mục 30 máy, MH-22, MH-23 theo v4.10.9 | Frontend; N-03, N-07, N-08 chờ chốt Q2, Q4, Q6, N-10 chờ BE-22 | [`backend/noi-backend.md`](backend/noi-backend.md) |
| Sửa báo cáo theo BS-28 → BS-55 | Người viết báo cáo | [`report/can-bo-sung-bao-cao.md`](report/can-bo-sung-bao-cao.md) |
| `items` cho `POST /orders` (BS-45), `POST /contact` (BS-47), API mới cho MH-19 (BS-43), `target` cho đánh giá (BS-44), `sort_by` và `order` (BS-42), `top_praise` và `top_complaint` (BS-38) | Backend | Như trên |
| Công thức mức rủi ro của MH-19 | Chốt lại sau khi nối backend và tinh chỉnh mô hình | BS-43 |
| Thay ảnh lấy từ CellphoneS trước khi công bố rộng rãi | Cả nhóm | [`ANH-SAN-PHAM.md`](ANH-SAN-PHAM.md) |
| Các mục A8–A11 và nhóm B của bản so sánh CellphoneS | Cả nhóm chọn | [`SO-SANH-CELLPHONES.md`](SO-SANH-CELLPHONES.md) |
| Thay hotline, Zalo mô phỏng bằng số thật rồi bật `live` | Khi có số | `src/config/contact.ts` |
| Chụp lại ảnh màn hình cho Phụ lục D | Sau khi giao diện chốt | [`DESIGN-SYNC.md`](DESIGN-SYNC.md) |

## 01/12/2026

| Commit | Việc | Tài liệu |
|---|---|---|
| `d807a54` | Nút Liên hệ và Lên đầu ở góc phải dưới khu mua sắm | BS-46, DESIGN-SYNC |
| `9928cdf` | Khảo sát CellphoneS, so sánh và đề xuất tính năng | [`SO-SANH-CELLPHONES.md`](SO-SANH-CELLPHONES.md) |
| `a0ad9ac` | Trang liên hệ `/contact`: gửi email, hotline, Zalo; chân trang có hotline và Zalo | BS-47 |
| `261e49e` | A7 thanh điều hướng dưới trên điện thoại; A3 thanh mua dính đáy ở MH-02; khung đáy màn hình dùng chung | BS-50 |
| `36a234f` | A2 ô tìm kiếm có gợi ý; A4 bộ lọc dính ở danh mục | BS-50 |
| `9091284` | A5 xem ảnh lớn ở MH-02; A6 sản phẩm đã lưu `/saved` | BS-48, BS-50 |
| `5751225` | A1 so sánh tối đa ba máy theo mười khía cạnh `/compare` (UC05) | BS-49 |
| `8dafe69` | Thanh dính không bỏ sót khi trang nhảy thẳng qua | |
| `bc9e377` | MH-02: làm lại khối "Khen chê theo từng khía cạnh", có tấm kính đọc kỹ khía cạnh đang chọn | BS-51 |
| (tài liệu) | Đối chiếu phần làm thêm với báo cáo, bổ sung chỗ còn sót | BS-42, BS-46, BS-47, BS-51 → BS-55 |
| (tài liệu) | Đọc `Aspectra-core`, `Aspectra-context`, đối chiếu với frontend: 61 điểm cuối, 32 đã có (20 lệch cấu trúc), 29 chưa có; hai bên theo hai bản báo cáo | [`backend/gui-backend.md`](backend/gui-backend.md), [`backend/noi-backend.md`](backend/noi-backend.md) |

**Quyết định trong ngày**

- Làm A1 → A7 của bản so sánh CellphoneS.
- Gửi email là một trang riêng, có hotline và Zalo; số hotline và Zalo là mô phỏng, công bố ở `/terms`, chỉ hiện dạng chữ để không gọi nhầm người khác.
- Gộp `theme-sao-vang` vào `main` rồi đẩy `main` lên GitHub, không chờ nối backend như quyết định ngày 30/11.
- Bật cờ `PHASE2.compare`: so sánh thuộc Giai đoạn 2 của báo cáo nhưng làm trước vì nằm trong mục tiêu 1.2.

**Lỗi sửa kèm**

- Tỉ lệ khen thấp vì nhiều lượt trung tính bị tô màu chê (ngăn xem nhanh trên thẻ). Giờ chỉ tô khi lượt chê nhiều hơn lượt khen.

## 30/11/2026

| Commit | Việc | Tài liệu |
|---|---|---|
| `348a0e5` | MH-03: câu giải thích chỉ ghi "Được xếp cao" ở nhóm đầu, nêu khía cạnh thiếu dữ liệu, báo lỗi khoảng giá tại ô, bản điện thoại | BS-37 |
| `0e16cf5` | Theme Sao vàng cho mọi màn, theo góp ý của giảng viên; trang chủ có banner theo nhu cầu, bảng xếp hạng, gợi ý theo túi tiền | BS-38, BS-39, DESIGN-SYNC mục A |
| `477edfa` | Ảnh thật cho 23 máy; menu danh mục theo ngành hàng, thêm bàn phím, chuột, tai nghe bằng cấu hình | BS-40, BS-41, ANH-SAN-PHAM |
| `327432a` | Phân trang và chọn số dòng cho các danh sách; sắp xếp hai chiều theo cột ở khu nhân viên; xem nhanh khía cạnh trên thẻ sản phẩm; khối kính ở MH-04, MH-05; kệ túi tiền lăn chuột để lướt ngang | BS-42, DESIGN-SYNC |
| `f87121a` | MH-19 hàng đợi sàng lọc: cần xử lý, đang xử lý, đã xử lý; chuyển đánh giá từ MH-18 | BS-43 |
| `70cc9bf` | MH-02: mục phản hồi về dịch vụ | BS-44 |
| `fe42584` | MH-19: giữ bình luận tối đa 1 tiếng | BS-43 |
| `2ceb22d` | Tài liệu: thêm nhật ký tiến độ, sửa README và bảng tổng hợp BS | TIEN-DO, README |
| `7305b68` | Trang `/dev/screens`: nạp dữ liệu demo và đăng nhập nhanh theo vai trò; bỏ `docs/demo/` khỏi kho mã | README |
| `12251ad` | Mua ngay chỉ đặt sản phẩm được chọn, không kèm hàng trong giỏ; "Đặt lại đơn hàng" cũng vậy | BS-45 |

**Quyết định trong ngày**

- Theme: chọn Sao vàng (trong bốn hướng), màu dịu bớt, trang chủ theo kiểu trang thương mại điện tử.
- Ảnh sản phẩm: ưu tiên trang của hãng, không có thì CellphoneS, không có nữa thì giữ hình minh họa.
- Danh sách: mọi danh sách có phân trang và chọn số dòng; danh sách của nhân viên sắp xếp được theo mọi cột. Không phân trang nội dung của một đơn hay giỏ hàng, thông số máy, bảng so sánh khi duyệt mô hình, các kệ nổi bật.
- MH-19: giữ bình luận tối đa 1 tiếng, quá hạn thì người khác nhận thay; mức rủi ro dùng công thức tạm.
- GitHub: chỉ đẩy lên khi nối xong backend.
- Cách làm việc: xong phần nào commit và ghi tài liệu phần đó.

**Lỗi sửa kèm**

- Bảng ở MH-12, 16, 21, 22 kéo rộng trang trên điện thoại.
- Ô tìm kiếm bị ép, không gõ được ở màn hình 768–1023 px.
- Mở thẳng một trang nhận nhầm vị trí cuộn của trang khác.
- Mua ngay và "Đặt lại đơn hàng" kèm luôn hàng đang có trong giỏ.
- Thẻ ở trang đăng nhập ghi số minh họa lệch với trang chủ; giờ lấy số liệu thật từ API.

## 24–25/11/2026

| Commit | Việc |
|---|---|
| `f3fb1ff` | Khởi tạo dự án React 19, TypeScript, Vite |
| `7fccd99`, `77033e4` | Đồng bộ theo báo cáo bản 24/11, gồm bản in lúc 22:30 |
| `5448563` | MH-01, MH-02 |
| `9d6c8ed` | MH-05 → MH-09, luồng mua hàng |
| `c7c8a6f` | MH-10, MH-11 |
| `403e8c6` | MH-03, MH-04 |
| `33aea1f` | MH-12, MH-13 |
| `6a7280c` | MH-15 → MH-18 |
| `3a9640d` | MH-21 → MH-23; đủ 20 màn Giai đoạn 1 |
