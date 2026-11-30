# Aspectra: Frontend

Website bán lẻ điện thoại có đủ chu trình mua bán: chọn hàng, đặt hàng, thanh toán, nhận hàng, đánh giá. Cảm xúc của khách hàng ở từng khía cạnh (pin, camera, hiệu năng…) được trích tự động từ đánh giá tiếng Việt và dùng để gợi ý sản phẩm, kèm giải thích dẫn về đánh giá gốc.
Đây là repo giao diện React của đồ án chuyên ngành (GVHD: PGS.TS Võ Thị Ngọc Châu). Backend dùng FastAPI và PostgreSQL, mô hình PhoBERT.

- Báo cáo: `docs/report/` (file PDF không được commit, lấy từ nhóm)
- Thiết kế: `docs/design/aspectra-ui-board.html` (23 màn hình, 24 board)
- Bản đồ màn hình (route, use case, API, trạng thái): [`docs/SCREENS.md`](docs/SCREENS.md)
- Chỗ board thiết kế còn lệch báo cáo: [`docs/DESIGN-SYNC.md`](docs/DESIGN-SYNC.md)

## Phạm vi

Theo báo cáo (Bảng 4.6, 5.52), **Giai đoạn 1 gồm 20 màn hình**:

- Khu mua sắm: MH-01 → MH-05
- Khu tài khoản người mua: MH-06 → MH-11 (giỏ hàng, đặt hàng, thanh toán, đơn hàng, viết đánh giá)
- Khu bán hàng: MH-12, MH-13
- Khu ngành hàng: MH-15 → MH-17 (MH-15 chưa có cảnh báo và kết xuất)
- Tra cứu đánh giá: MH-18
- Khu quản trị hệ thống: MH-21 → MH-23

Giai đoạn 2 gồm MH-14, MH-19, MH-20, cùng cảnh báo và kết xuất trên MH-15, so sánh sản phẩm và lưu tiêu chí ưu tiên. Link tới các tính năng này đang tắt bằng cờ trong `src/config/features.ts`.

## Chạy dự án

Cần Node 22.22 trở lên.

```bash
npm install
cp .env.example .env.local     # mặc định đang bật mock API
npm run dev                    # http://localhost:5173
```

Khi `VITE_ENABLE_MOCKS=true`, app không cần backend. Mọi lệnh gọi `/api/v1` được MSW giả lập theo đúng đặc tả: tồn kho, trạng thái đơn, thanh toán giả lập, phân quyền và mã lỗi. Dữ liệu mock (giỏ, đơn, phiên đăng nhập) được giữ khi tải lại trang (F5) cho tới khi đóng tab. Muốn về dữ liệu mẫu ban đầu thì bấm nút trên trang `/dev/screens`.

Mục lục mọi màn hình (chỉ có khi dev): http://localhost:5173/dev/screens

Tài khoản mẫu, dùng chung mật khẩu `matkhau123`:

| Email                   | Vai trò             | Vào được                                          |
| ----------------------- | ------------------- | ------------------------------------------------- |
| `buyer@aspectra.test`   | Người mua           | Mua sắm, tài khoản người mua                      |
| `buyer2@aspectra.test`  | Người mua (thứ hai) | Như trên; dùng để thử hai người cùng đặt món cuối |
| `banhang@aspectra.test` | Nhân viên bán hàng  | Khu bán hàng (`/sales`)                           |
| `quanly@aspectra.test`  | Quản lý ngành hàng  | Khu ngành hàng (`/category`)                      |
| `cskh@aspectra.test`    | Chăm sóc khách hàng | Khu CSKH (`/cs`)                                  |
| `cskh2@aspectra.test`   | Chăm sóc khách hàng | Khu CSKH (`/cs`)                                  |
| `admin@aspectra.test`   | Quản trị hệ thống   | Khu quản trị (`/admin`)                           |

Để nối backend thật: đặt `VITE_ENABLE_MOCKS=false` và cho `VITE_API_PROXY_TARGET` trỏ tới FastAPI (mặc định `http://localhost:8000`).

## Scripts

| Lệnh                     | Việc                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `npm run dev`            | Chạy dev server                                                                         |
| `npm run build`          | Kiểm tra kiểu rồi build ra `dist/` (không chứa code mock)                               |
| `npm run typecheck`      | Chỉ kiểm tra kiểu (TypeScript 7)                                                        |
| `npm run lint`           | oxlint                                                                                  |
| `npm run format`         | Prettier, tự sắp xếp class Tailwind                                                     |
| `npm test`               | Vitest: test hợp đồng API theo test case của báo cáo, smoke test mọi route theo vai trò |
| `npm run gen:api`        | Sinh kiểu TypeScript từ `http://localhost:8000/openapi.json` ra `src/api/schema.gen.ts` |
| `npm run design:extract` | Tách board thiết kế thành từng màn trong `docs/design/screens/`                         |
| `npm run docs:screens`   | Sinh lại `docs/SCREENS.md` từ `src/app/screens.ts`                                      |

## Công nghệ

React 19 và TypeScript là lựa chọn của báo cáo (mục 5.2.1). Phần còn lại:

- **Vite 8**: build và dev server
- **React Router 8** (data router): bộ lọc giữ trên URL, chia code theo trang
- **TanStack Query 5**: gọi API và cache. Thống kê chỉ đổi sau mỗi lượt batch được công bố
- **axios**: client HTTP, gắn JWT, `Idempotency-Key`, chuẩn hóa lỗi
- **Zustand**: phiên đăng nhập
- **Tailwind CSS 4**: design token theo Bảng D.1 của báo cáo
- **react-hook-form và zod**: form
- **MSW 3**: mock API khi dev và khi test
- **Vitest**: test

## Cấu trúc

```
src/
  app/            router (sáu khu), guard phân quyền, provider, registry màn hình (screens.ts)
  api/            client, kiểu dữ liệu (types.ts), hàm gọi API + hook React Query theo nhóm,
                  thông điệp theo mã lỗi (error-messages.ts)
  components/     component dùng chung (icons, ScreenPlaceholder…)
  config/         biến môi trường, cờ tính năng Giai đoạn 2
  constants/      khía cạnh, cực cảm xúc; vai trò, quyền vào khu; trạng thái đơn, thanh toán, tồn kho
  layouts/        ShopLayout (mua sắm, tài khoản), StaffLayout (bốn khu nhân viên)
  mocks/          db.ts (kho dữ liệu), routes/ (handler theo khu), dữ liệu mẫu
  pages/          mỗi màn một file: shop/ sales/ category/ cs/ admin/, cùng TermsPage
  stores/         Zustand (phiên đăng nhập)
  styles/         index.css: token và lớp component (.btn, .chip, .pill, .insufficient…)
  test/           setup và helper cho Vitest
docs/             thiết kế, báo cáo, SCREENS.md, DESIGN-SYNC.md
docker/           cấu hình nginx cho container frontend
```

Đủ 20 màn Giai đoạn 1 đã có giao diện thật. Ba màn Giai đoạn 2 (MH-14, MH-19, MH-20) vẫn hiển thị `ScreenPlaceholder`, liệt kê thành phần, trạng thái, endpoint và chỗ board còn lệch. Làm xong màn nào thì đổi `status` của màn đó trong `src/app/screens.ts`.

Thành phần dùng chung nằm ở `src/components/`:

- `product/`: thẻ sản phẩm, ảnh minh họa, nút thêm vào giỏ, khối cam kết.
- `aspects/`, `review/`: biểu đồ khía cạnh, mục đánh giá.
- `orders/`: nhãn trạng thái, dòng thời gian, hộp hủy đơn.
- `shop/`: thanh tiến trình mua hàng, tổng đơn, QR minh họa.
- `ui/`: ô nhập, phân trang, bộ chọn số lượng, sao, hộp lỗi.

## Thử nhanh trên trình duyệt

Chạy `npm run dev` rồi mở http://localhost:5173, đăng nhập bằng tài khoản mẫu ở trên.

| Vai trò            | Luồng nên thử                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Khách              | Trang chủ lọc và sắp xếp; chi tiết sản phẩm, bấm một khía cạnh để lọc đánh giá; gợi ý theo khía cạnh; phân tích tức thời             |
| Người mua          | Thêm vào giỏ → đặt hàng COD hoặc trực tuyến → thanh toán giả lập → kết quả; đơn hàng của tôi, hủy đơn; viết đánh giá khi đơn đã giao |
| Nhân viên bán hàng | Xác nhận → đang giao → đã giao; hủy đơn có lý do; đánh dấu đã hoàn tiền cho đơn trực tuyến bị hủy                                    |
| Quản lý ngành hàng | Ma trận điểm chê, bấm ô để xem đánh giá; thêm, sửa sản phẩm, điều chỉnh tồn kho                                                      |
| CSKH               | Tra cứu đánh giá theo khía cạnh, cực, độ tin cậy; mở tóm tắt đơn                                                                     |
| Quản trị           | Tạo nhân viên, khóa tài khoản, xem nhật ký; khôi phục phiên bản; duyệt mô hình → duyệt công bố; đổi lịch chạy                        |

Muốn thử viết đánh giá thì đơn phải ở trạng thái "đã giao": đăng nhập `banhang@aspectra.test` rồi chuyển đơn qua từng bước. Dữ liệu được giữ khi tải lại trang; nút về dữ liệu mẫu nằm ở `/dev/screens`.

## Quy ước

- **Thiết kế**: làm theo báo cáo (mục 5.3.8, Bảng D.1, Bảng 5.52); giao diện chi tiết lấy từ board. Chỗ board lệch thì làm theo báo cáo và xem `docs/DESIGN-SYNC.md`. Token nằm trong `src/styles/index.css`:
  - Be Vietnam Pro, nội dung 14px, tiêu đề `.h1` / `.title-page` (20–26px).
  - Nút và ô nhập bo 8px, cao 40px (`h-ctl`); dưới 768px tự lên 44px cho vùng chạm.
  - Khung nội dung 1.200px (`.ctn`), giá màu đỏ (`.price`).
  - Không viết thẳng mã màu vào component.
- **Ghi chú giả lập**: màn nghiệp vụ không ghi "giả lập" hay "mô phỏng". Ngoại lệ duy nhất là dòng nhắc thanh toán ở chân trang và nhãn môi trường giả lập trên MH-08 (mục 5.3.8). Chi tiết nằm ở trang `/terms` (mục 4.1.4).
- **Mỗi màn gắn `data-screen="MH-xx"`** ở phần tử gốc. Smoke test dựa vào thuộc tính này để kiểm tra route và phân quyền.
- **Chỉ hiện thao tác hợp lệ**: dùng `BUYER_CANCELLABLE`, `STAFF_NEXT_STATUS`, `can_review`… Các bước có hậu quả lớn luôn có bước xác nhận: hủy đơn, ngừng kinh doanh, khóa tài khoản, duyệt mô hình, duyệt công bố. Hủy đơn bắt buộc nêu lý do.
- **Thông báo lỗi** lấy từ `describeError(error)` theo Bảng C.2, gồm thông điệp và `action` (sửa trường, về giỏ, tải lại…). Không tự viết chữ trong component.
- **Trạng thái lọc, sắp xếp, trang** để trên URL (`useSearchParams`).
- **Gọi API** qua hook trong `src/api` (`useProducts`, `useCreateOrder`…). Không gọi axios trực tiếp trong component.
- **Quy tắc hiển thị nghiệp vụ**:
  - Khía cạnh dưới 8 lượt nhắc dùng kiểu `.insufficient`: viền nét đứt, sọc chéo, kèm số lượt. Không dùng thanh rỗng hay số 0.
  - Mọi tỉ lệ đi kèm số lượt nhắc.
  - Nhãn dưới ngưỡng τ hiện "chưa chắc chắn".
  - Không hiển thị thông tin định danh người viết đánh giá.
  - Cờ bất thường có ký hiệu ▲ / ★, không chỉ dựa vào màu.

## Hợp đồng API

Kiểu dữ liệu ở `src/api/types.ts`, viết tay theo báo cáo Bảng 5.51 (mua sắm, mua bán, đánh giá), Phụ lục C (Bảng C.1 khu quản trị, Bảng C.2 mã lỗi). Khi backend chạy được thì chạy `npm run gen:api` rồi thay dần.

- Mọi đường dẫn có tiền tố `/api/v1`. Token JWT gửi trong `Authorization: Bearer …`.
- `POST /orders` mang tiêu đề `Idempotency-Key`. Tạo khóa một lần khi vào trang đặt hàng bằng `createIdempotencyKey()`, giữ nguyên khi người dùng bấm lại.
- Tham số mảng gửi dạng lặp khóa: `?aspects=BATTERY&aspects=CAMERA`, đúng cách FastAPI đọc `list[str]`.
- Lỗi theo cấu trúc `{ code, message, details }` (mục 5.3.7), mã lỗi theo Bảng C.2. Đơn của người khác trả 404, không phải 403.
- Phân trang: `page` từ 1, `size` mặc định 20 (đánh giá: 10), tối đa 50; phản hồi gồm `items, page, size, total`.

Test hợp đồng nằm ở `src/api/*.test.ts` và chạy test case của báo cáo qua client và mock:

| File                   | Test case                                                          |
| ---------------------- | ------------------------------------------------------------------ |
| `api.contract.test.ts` | TC-01 → TC-28; quy ước phân trang, Bảng C.2                        |
| `api.commerce.test.ts` | TC-29 → TC-46; hoàn tiền, sắp xếp đơn, thanh toán giả lập          |
| `api.admin.test.ts`    | TC-48 → TC-59; CSKH xem đơn, nhật ký, khôi phục mô hình, lịch chạy |

Riêng TC-21 → TC-23 và TC-47 kiểm thử mô hình và lượt batch, thuộc backend.

Đổi hợp đồng API thì sửa đồng thời ba chỗ: `types.ts`, `mocks/routes/*` và test.

Test giao diện của từng màn nằm cạnh trang (ví dụ `src/pages/shop/HomePage.test.tsx`). Các test này dựng cả app trên mock bằng `renderAt(path)` trong `src/test/render-app.tsx`, rồi bấm và kiểm tra như người dùng.

## Thiết kế và các chỗ báo cáo còn thiếu

- **Đã chốt: báo cáo là nguồn chuẩn**; board lệch thì board sửa. Từ bản 22:30 ngày 24/11, Bảng D.1 đã theo ngôn ngữ thiết kế của board. Phần board còn lệch, chủ yếu là nội dung vài màn và cỡ chữ khu quản trị, nằm ở [`docs/DESIGN-SYNC.md`](docs/DESIGN-SYNC.md).
- **Chỗ báo cáo còn thiếu** nằm ở [`docs/report/can-bo-sung-bao-cao.md`](docs/report/can-bo-sung-bao-cao.md):
  - BS-01 → BS-27 đã được bổ sung trong bản 22:30.
  - Còn BS-28 → BS-34. Ví dụ: chỗ lưu lần đánh dấu đã hoàn tiền, chức năng đổi mật khẩu.
- Chỗ báo cáo chưa nói rõ cấu trúc được đánh dấu `[GIẢ ĐỊNH]` trong `src/api/types.ts`. Khi báo cáo chốt khác đi, sửa `types.ts`, `mocks/routes/*` và test.

## Docker

`Dockerfile` build bản production rồi phục vụ bằng nginx. Đây là container `frontend`, một trong ba container của hệ thống (frontend, backend, db; báo cáo mục 5.3.1). Nginx chuyển `/api/` tới `API_UPSTREAM`, mặc định `http://backend:8000`.

```bash
docker build -t aspectra-frontend .
docker run -p 8080:80 -e API_UPSTREAM=http://backend:8000 aspectra-frontend
```
