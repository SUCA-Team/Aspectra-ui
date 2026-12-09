# Nguồn ảnh sản phẩm

Ảnh nằm ở `public/products`, gắn vào danh mục mock trong `src/mocks/data/product-images.ts`. Lấy ngày 30/11/2026.

**Từ 09/12/2026 chỉ còn ảnh của 7/8 máy thật Nhóm A** (Q2, N-03): danh mục theo 30 máy của backend, 22 máy Nhóm B là máy hư cấu nên dùng hình minh họa (`src/lib/phone-art.ts`); Galaxy A50s chưa có ảnh. Ảnh của 16 máy không còn trong danh mục đã xóa khỏi `public/products`. Với backend thật, Duy có thể điền đường dẫn `/products/<tên file>-1.webp` vào `image_url`.

**Lưu ý bản quyền.** Ảnh thuộc về hãng sản xuất và nguồn công bố. Nhóm chỉ dùng để mô phỏng trong đồ án, không mua bán; trang Điều khoản sử dụng có ghi rõ. Ảnh từ CellphoneS chưa được xin phép: cần thay bằng ảnh có giấy phép hoặc xin phép trước khi công bố rộng rãi, đưa vào kho mã công khai hoặc dùng ngoài đồ án. Khi đưa ảnh màn hình vào báo cáo, ghi nguồn theo bảng này.

**Thứ tự chọn nguồn:** trang của hãng, rồi CellphoneS, rồi tìm hình ảnh; không có thì giữ hình minh họa. Trang của Xiaomi và Samsung Newsroom chặn truy cập tự động, Vsmart không còn trang.

| Máy | Tên file | Nguồn | Trang | Xử lý |
|---|---|---|---|---|
| iPhone 7 Plus | `iphone-7-plus` | Hãng: Apple Support, "Identify your iPhone model" | <https://support.apple.com/en-us/108044> | Tách nền; cắt phần cạnh bên |
| Samsung Galaxy A51 | `samsung-galaxy-a51` | Hãng: Samsung Mobile Press | <https://www.samsungmobilepress.com/media-assets/galaxy_a51?tab=images> | Tách nền; ghép mặt sau với mặt trước; kèm hai ảnh rời |
| Samsung Galaxy A71 | `samsung-galaxy-a71` | Hãng: Samsung Mobile Press | <https://www.samsungmobilepress.com/media-assets/galaxy_a71?tab=images> | Tách nền; ghép mặt sau với mặt trước; kèm hai ảnh rời |
| Samsung Galaxy A50 | `samsung-galaxy-a50` | Hãng: Samsung Mobile Press | <https://www.samsungmobilepress.com/media-assets/galaxy_a50?tab=images> | Tách nền; ghép mặt sau với mặt trước; kèm hai ảnh rời |
| Samsung Galaxy A70 | `samsung-galaxy-a70` | Hãng: Samsung Mobile Press | <https://www.samsungmobilepress.com/media-assets/galaxy_a70?tab=images> | Tách nền; ghép mặt sau với mặt trước; kèm hai ảnh rời |
| Xiaomi Redmi Note 9S | `xiaomi-redmi-note-9s` | CellphoneS | <https://cellphones.com.vn/xiaomi-redmi-note-9s> | Tách nền |
| Vsmart Joy 3 | `vsmart-joy-3` | CellphoneS | <https://cellphones.com.vn/vsmart-joy-3.html> | Tách nền |

## Thêm ảnh cho máy mới

1. Đặt file `.webp` nền trong suốt, cao 720 px, vào `public/products/<tên>-1.webp`.
2. Thêm một dòng vào `src/mocks/data/product-images.ts` và một dòng vào bảng trên.
3. Với backend thật, ảnh lấy từ `image_url` và `images` của API; không cần sửa giao diện.
