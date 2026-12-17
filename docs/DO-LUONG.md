# Đo hiệu năng và tương thích của giao diện (báo cáo mục 7.1)

Số đo của lần đo ngày 14/12/2026 trên commit `0a3a6f4`; phần thử trên điện thoại thật đo ngày 17/12/2026. Mã đo ở `scripts/do-luong/`, chạy lại được theo các bước dưới.

## 1. Lighthouse

**Điều kiện đo.**

| Mục | Giá trị |
|---|---|
| Bản đo | Bản build triển khai: ảnh Docker của `Dockerfile` (nginx phục vụ `dist`, nén gzip), chạy ở `localhost:8080`; `/api` chuyển sang backend thật `Aspectra-core` `29676c8` chạy bằng Docker Compose |
| Công cụ | Lighthouse 13.8.0 (dòng lệnh), trình duyệt Edge 159 chế độ không giao diện |
| Cấu hình | Di động: mặc định của Lighthouse (giả lập điện thoại tầm trung, mạng 4G chậm, CPU chậm 4 lần). Máy tính: `--preset=desktop`. Chỉ ba nhóm Performance, Accessibility, Best Practices |
| Số lần | 5 trang × 2 cấu hình × 3 lần = 30 lần; mỗi ô lấy lần chạy có điểm Performance trung vị |
| Máy đo | AMD Ryzen 7 7735HS (8 nhân, 16 luồng), Windows 11; benchmarkIndex của Lighthouse 1.798–2.751 |
| MH-06 | Phải đăng nhập: giữ phiên (`--disable-storage-reset`), xóa bộ đệm HTTP trước mỗi lần để vẫn đo như lần tải đầu |

**Kết quả.**

| Trang | Cấu hình | Performance (3 lần) | Accessibility | Best Practices | LCP (s) | CLS | TBT (ms) | JS tải về (KB) |
|---|---|---|---|---|---|---|---|---|
| MH-01 Trang chủ | Di động | **97** (98/96/97) | 100 | 100 | 1,77 | 0,003 | 147 | 175,3 |
| | Máy tính | **100** | 100 | 100 | 0,25 | 0,002 | 0 | 175,3 |
| MH-02 Chi tiết sản phẩm | Di động | **87** (85/87/87) | 100 | 100 | 3,92 | 0,007 | 133 | 183,3 |
| | Máy tính | **100** | 100 | 100 | 0,82 | 0,024 | 0 | 183,3 |
| MH-03 Gợi ý theo khía cạnh | Di động | **96** (94/96/97) | 100 | 100 | 1,55 | 0,084 | 139 | 168,7 |
| | Máy tính | **100** | 100 | 100 | 0,75 | 0,002 | 0 | 168,7 |
| MH-04 Phân tích tức thời | Di động | **99** (99/99/99) | 100 | 100 | 1,53 | 0,002 | 108 | 162,6 |
| | Máy tính | **100** | 100 | 100 | 0,25 | 0,004 | 0 | 162,6 |
| MH-06 Giỏ hàng | Di động | **99** (99/98/99) | 100 | 100 | 0,90 | 0,045 | 99 | 162,6 |
| | Máy tính | **100** | 100 | 100 | 0,24 | 0,003 | 0 | 162,6 |

Đường dẫn: MH-01 `/`, MH-02 `/products/8` (iPhone 7 Plus), MH-03 `/recommend?aspects=BATTERY,CAMERA`, MH-04 `/analyze`, MH-06 `/cart` (một máy trong giỏ). "JS tải về" là tổng dung lượng truyền của các tệp JavaScript, đã nén gzip ở mức nginx dùng (6).

**Bốn vấn đề phát hiện khi chuẩn bị đo và ở lần đo đầu, đã sửa trước lần đo trên.**

| Vấn đề | Trước khi sửa | Sửa | Commit |
|---|---|---|---|
| nginx không nén (phát hiện khi kiểm tra header trước lần đo đầu) | JS truyền nguyên bản, 510–525 KB mỗi trang theo kích thước tệp | Bật gzip cho JS, CSS, JSON, SVG | `6915062` |
| Bố cục xô lệch khi tải (CLS) | MH-03 0,63–0,65 (Performance 76–77), MH-02 máy tính 0,28 (Performance 86) | Khung nội dung cao tối thiểu bằng màn hình để chân trang không nhảy; khung chờ của MH-03 không bị dùng lại cho danh sách thật; thứ tự và tên khía cạnh của `/aspects` khớp backend nên dải chip không đổi khi dữ liệu về | `d3fa7df` |
| Phông chữ tải từ Google Fonts | Thêm hai lượt kết nối tới máy chủ khác, chữ đổi phông giữa chừng | Tự phục vụ Be Vietnam Pro (giấy phép SIL OFL 1.1, `public/fonts/OFL.txt`), tải trước hai độ đậm 400, 700 (khoảng 66 KB) | `d3fa7df` |
| Accessibility 94–98 | Tiêu đề chân trang nhảy cấp từ h1 xuống h4 (mọi trang); trên di động các liên kết ở đầu trang mất tên vì chữ bị ẩn hẳn (`link-name`) | Tiêu đề chân trang thành h2; chữ của liên kết chỉ ẩn khỏi mắt trên màn hình hẹp, trình đọc màn hình vẫn đọc; nhãn của nút giỏ hàng và nút khen chê bắt đầu bằng đúng chữ hiển thị | `d3fa7df` |

**Còn lại: LCP của MH-02 trên di động 3,92 giây**, trên ngưỡng "tốt" 2,5 giây của Core Web Vitals. Nguyên nhân là chuỗi tải nối tiếp của ứng dụng một trang: HTML → JS chính → JS của trang chi tiết (tải khi vào trang) → gọi API sản phẩm → mới vẽ ảnh sản phẩm (phần tử LCP). Hướng sửa: gọi API ngay trong loader của route, song song với việc tải JS của trang, và tải trước ảnh sản phẩm. Chưa làm vì cần đổi cách nạp dữ liệu của trang.

## 2. Kích thước gói JavaScript

`npm run build` rồi `node scripts/do-luong/bundle-size.mjs`. Nén gzip mức 9, cùng cách đo ứng dụng mẫu ở báo cáo mục 5.2.1.

| Phần | KB gzip |
|---|---|
| JS tải lần đầu, mọi trang (`index`, `api`, `jsx-runtime`) | 155,6 |
| Chunk riêng của trang, tải khi vào trang | MH-01 5,8; MH-02 9,6; MH-03 5,0; MH-04 3,2; MH-06 2,2; MH-22 8,0 |
| CSS | 14,8 |
| Phông chữ tải trước (4 tệp woff2) | 65,7 |

Thành phần của 155,6 KB, ước lượng theo sourcemap (`vite build --sourcemap`):

| Thành phần | KB gzip | So với ứng dụng mẫu React ở mục 5.2.1 (79 KB) |
|---|---|---|
| React, React DOM, scheduler | khoảng 67 | Bằng phần lõi 66 KB của ứng dụng mẫu |
| React Router (chế độ data router, có loader và route tải lười) | khoảng 31 | Ứng dụng mẫu khoảng 13 KB |
| axios | khoảng 21 | Không có |
| TanStack Query, zustand | khoảng 14 | Không có |
| Mã của ứng dụng (khung trang, thành phần chung, lớp gọi API) | khoảng 27 | Ứng dụng mẫu chỉ có hai trang |

Phần lõi React đúng như số đo ở mục 5.2.1. Phần nặng thêm khoảng 77 KB đến từ thư viện gọi API và quản lý dữ liệu, không có trong ứng dụng mẫu. Nếu cần giảm: thay axios bằng `fetch` có sẵn của trình duyệt (bớt khoảng 20 KB).

## 3. Tương thích nhiều kích thước màn hình (NF-06)

Chạy trên bản dev với mock (`npm run dev`), dữ liệu demo nạp ở `/dev/screens`, mỗi khu đăng nhập đúng vai trò. Mỗi trang mở ở năm độ rộng 360, 390, 768, 1.024, 1.440 (giả lập kích thước màn hình qua DevTools), chờ tải xong rồi chạy `scripts/do-luong/tran-ngang.js` trong trang: so chiều rộng cuộn với chiều rộng màn hình và liệt kê phần tử vượt ra ngoài, bỏ qua phần tử nằm trong khung tự cuộn (bảng của khu nhân viên).

| Khu | Trang |
|---|---|
| Mua sắm, khách | MH-01 `/`, MH-02 `/products/8`, MH-03 `/recommend?aspects=BATTERY,CAMERA`, MH-04 `/analyze`, MH-05 `/login`, MH-24 `/compare`, MH-26 `/contact` |
| Người mua | MH-06 `/cart`, MH-07 `/checkout`, MH-10 `/account/orders` |
| Bán hàng | MH-12 `/sales/orders` |
| Ngành hàng | MH-15 `/category/overview`, MH-16 `/category/products`, MH-18 `/category/reviews` |
| CSKH | MH-19 `/cs/moderation` |
| Quản trị | MH-21 `/admin/accounts`, MH-22 `/admin/models`, MH-23 `/admin/runs` |

Kết quả 14/12/2026: 18 trang × 5 độ rộng = 90 trường hợp, **không trường hợp nào tràn ngang**. Các bảng của khu nhân viên rộng hơn màn hình điện thoại (ví dụ MH-23 ở 360: bảng 520 và 760 điểm ảnh) đều cuộn trong khung riêng. Ở 360, MH-02 xếp một cột, tỉ lệ khen chê theo khía cạnh hiện thành danh sách, thanh điều hướng nằm ở đáy màn hình.

### Trên điện thoại thật (17/12/2026)

Đây là phương pháp kiểm chứng của NF-06 ở báo cáo Bảng 4.7.

**Điều kiện.**
- Máy: vivo V2405A, Android 16, Chrome 159, màn hình 411 × 760 điểm ảnh CSS.
- Máy tính chạy `npm run dev -- --host` (mock), điện thoại mở trang qua Wi-Fi.
- Máy tính điều khiển tab của điện thoại qua gỡ lỗi không dây: `adb pair`, `adb connect`, rồi `adb forward tcp:9240 localabstract:chrome_devtools_remote`.
- Mỗi trang chạy `scripts/do-luong/dien-thoai.js`. Dùng cùng 18 trang ở bảng trên, đăng nhập đúng vai trò.

| Kiểm | Lần đầu | Sau khi sửa |
|---|---|---|
| Tràn ngang | Không trang nào | Không trang nào |
| Chữ bị cắt ngoài ý muốn (không tính "…" và cắt dòng có chủ ý) | Không trang nào | Không trang nào |
| Trang sập | MH-07 `/checkout`: "crypto.randomUUID is not a function" | Không trang nào |
| Nút, ô nhập nhỏ hơn 44 × 44 mà chạm cách tâm 21 điểm ảnh không trúng (Bảng D.1) | Có (danh sách dưới) | Không còn |

**Nút nhỏ hơn 44 × 44 ở lần đầu.**
- Nút Danh mục: 38 × 44.
- Nút Tìm: 54 × 32. Ô tìm kiếm ở đầu trang: cao 21.
- Nút −/+ số lượng: 44 × 42.
- Lưu, So sánh trên thẻ sản phẩm: 36 × 36.
- Liên kết công cụ ở MH-02: cao 36.
- Nút bỏ máy khỏi so sánh: 32 × 32.
- Ô tìm kiếm ở MH-16, MH-19: cao 21.
- "Mở đơn liên quan", "Đổi lịch": cao 20.

**Sửa.**
- `ae31ee2`:
  - Trên màn hình dưới 768, nút trông nhỏ có thêm một lớp vô hình 44 × 44 đặt giữa nút, nên hình dáng nút không đổi.
  - Ô tìm kiếm cao bằng khung chứa.
  - Nút −/+ cao 44.
  - Nút Danh mục rộng tối thiểu 44.
- `6bdef24`, trang đặt hàng sập: địa chỉ `http://192.168.x.x` không phải ngữ cảnh an toàn nên trình duyệt không có `crypto.randomUUID`. Khóa chống trùng giờ tạo bằng `crypto.getRandomValues`.
  - Lần thử trên Chrome máy tính, cũng mở qua địa chỉ Wi-Fi ở 411 điểm ảnh: trang hiện bình thường, đặt được đơn, khóa gửi đi đúng dạng uuid v4.
  - Trang này chưa được kiểm lại trên chính chiếc điện thoại, vì máy đã ngắt gỡ lỗi không dây sau lần chạy thứ hai.

**Ghi nhận, chưa sửa.**
- Một số liên kết cao 16–20 điểm ảnh: liên kết chân trang, đường dẫn phân cấp, liên kết "Thông số" ở MH-02.
  - Bảng D.1 chỉ quy định nút, ô nhập, chip lọc và phân trang.
  - Các liên kết này đạt mức 24 × 24 của WCAG 2.5.8 nhờ khoảng cách giữa các liên kết (Lighthouse `target-size` đạt).
- Chữ 11 điểm ảnh ở nhãn thanh điều hướng đáy và số lượt đánh giá trên thẻ.
- Nút nổi "So sánh (n)" và nút Liên hệ che một phần nội dung khi đang cuộn.

## Chạy lại

1. `docker build -t aspectra-ui:local .` rồi chạy cùng backend: `docker run -p 8080:80 -e API_UPSTREAM=http://host.docker.internal:<cổng backend> aspectra-ui:local`.
2. Mở Edge hoặc Chrome với `--remote-debugging-port=9335`, đăng nhập tài khoản người mua, thêm một máy vào giỏ.
3. `bash scripts/do-luong/lighthouse.sh lighthouse-ket-qua`: chạy 30 lần (khoảng 15 phút) rồi in bảng trung vị. Bảng in lại riêng: `node scripts/do-luong/lighthouse-median.mjs lighthouse-ket-qua`.
4. Thử trên điện thoại:
   - Bật Tùy chọn nhà phát triển, rồi Gỡ lỗi không dây.
   - Ghép đôi bằng mã: `adb pair <IP:cổng ghép đôi> <mã>`, rồi `adb connect <IP:cổng gỡ lỗi>`.
   - Chuyển tiếp cổng: `adb forward tcp:9240 localabstract:chrome_devtools_remote`. Danh sách tab của Chrome trên điện thoại hiện ở `http://127.0.0.1:9240/json/list`.
   - Ở tab đang mở trang, gửi `Runtime.evaluate` với nội dung `scripts/do-luong/dien-thoai.js` (hoặc mở `chrome://inspect` trên máy tính rồi dán vào Console).
   - Xong thì `adb forward --remove tcp:9240` và tắt Gỡ lỗi không dây.
