# Aspectra: Frontend

Website bán lẻ điện thoại. Cảm xúc của khách hàng ở từng khía cạnh (pin, camera, hiệu năng…) được trích tự động từ đánh giá tiếng Việt và dùng để gợi ý sản phẩm, kèm giải thích dẫn về đánh giá gốc.
Đây là repo giao diện React của đồ án chuyên ngành (GVHD: PGS.TS Võ Thị Ngọc Châu). Backend dùng FastAPI và PostgreSQL, mô hình PhoBERT.

- Báo cáo: `docs/report/` (file PDF không được commit, lấy từ nhóm)
- Thiết kế: `docs/design/aspectra-ui-board.html` (24 màn hình)
- Bản đồ màn hình (route, use case, API, trạng thái): [`docs/SCREENS.md`](docs/SCREENS.md)

## Chạy dự án

Cần Node 22.22 trở lên.

```bash
npm install
cp .env.example .env.local     # mặc định đang bật mock API
npm run dev                    # http://localhost:5173
```

Khi `VITE_ENABLE_MOCKS=true`, app không cần backend: mọi lệnh gọi `/api/v1` được MSW trả dữ liệu giả, lấy từ dữ liệu mẫu của bản thiết kế.

- Mục lục mọi màn hình (chỉ có khi dev): http://localhost:5173/dev/screens
- Tài khoản mẫu, dùng chung mật khẩu `matkhau123`:

  | Email                  | Vai trò             |
  | ---------------------- | ------------------- |
  | `buyer@aspectra.test`  | Người mua           |
  | `quanly@aspectra.test` | Quản lý ngành hàng  |
  | `cskh@aspectra.test`   | Chăm sóc khách hàng |
  | `admin@aspectra.test`  | Quản trị hệ thống   |

Để nối backend thật, đặt `VITE_ENABLE_MOCKS=false` và cho `VITE_API_PROXY_TARGET` trỏ tới FastAPI (mặc định `http://localhost:8000`). Vite dev server sẽ chuyển tiếp `/api` sang đó.

## Scripts

| Lệnh                     | Việc                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| `npm run dev`            | Chạy dev server                                                                                     |
| `npm run build`          | Kiểm tra kiểu rồi build ra `dist/`                                                                  |
| `npm run typecheck`      | Chỉ kiểm tra kiểu (TypeScript 7)                                                                    |
| `npm run lint`           | oxlint                                                                                              |
| `npm run format`         | Prettier, tự sắp xếp class Tailwind                                                                 |
| `npm test`               | Vitest: kiểm thử hợp đồng API (TC-01 → TC-28) và smoke test các route                               |
| `npm run gen:api`        | Sinh kiểu TypeScript từ `http://localhost:8000/openapi.json` của backend ra `src/api/schema.gen.ts` |
| `npm run design:extract` | Tách board thiết kế thành từng màn trong `docs/design/screens/`                                     |

## Công nghệ

React 19 và TypeScript là lựa chọn của báo cáo (mục 5.2.1). Phần còn lại:

- **Vite 8**: build và dev server
- **React Router 8** (data router): bộ lọc giữ trên URL, chia code theo trang
- **TanStack Query 5**: gọi API và cache. Dữ liệu thống kê chỉ đổi sau mỗi lượt chạy batch nên cache được
- **axios**: client HTTP, gắn JWT, chuẩn hóa lỗi
- **Zustand**: phiên đăng nhập
- **Tailwind CSS 4**: design token lấy từ bản thiết kế
- **react-hook-form và zod**: form (đã cài, chưa dùng)
- **MSW 3**: mock API khi dev và khi test
- **Vitest**: test

## Cấu trúc

```
src/
  app/            router, guard phân quyền, provider, registry màn hình (screens.ts)
  api/            client axios, kiểu dữ liệu, hàm gọi API và hook React Query theo nhóm
  components/     component dùng chung (icons, ScreenPlaceholder…)
  constants/      10 khía cạnh, cực cảm xúc, vai trò và quyền vào khu
  layouts/        ShopLayout (khu mua sắm), StaffLayout (khu quản trị, sidebar theo khu)
  pages/          mỗi màn một file: shop/ sales/ category/ cs/ admin/
  mocks/          handler MSW và dữ liệu giả
  stores/         Zustand (phiên đăng nhập)
  styles/         index.css: design token và các lớp component (.btn, .chip, .pill…)
docs/             thiết kế, báo cáo, SCREENS.md
docker/           cấu hình nginx cho container frontend
```

Hiện mỗi page mới chỉ hiển thị `ScreenPlaceholder`, liệt kê use case, endpoint và các trạng thái thiết kế cần làm. Làm xong màn nào thì thay placeholder bằng giao diện thật và đổi `status` của màn đó trong `src/app/screens.ts`.

## Quy ước

- **Màu và kích thước** lấy từ token trong `src/styles/index.css`, ví dụ `bg-primary`, `text-ink`, `border-line`, `bg-pos`, `text-neg-fg`. Không viết thẳng mã màu vào component. Các lớp `.btn`, `.chip`, `.card`, `.pill`, `.note`, `.inp` có cùng tên với file thiết kế để dễ đối chiếu.
- **Khía cạnh và cực cảm xúc** dùng mã trong `src/constants/aspects.ts` (`BATTERY`, `positive`…), khớp kiểu liệt kê trong CSDL. Tên tiếng Việt lấy từ `ASPECT_LABELS`.
- **Trạng thái lọc, sắp xếp, trang** để trên URL (`useSearchParams`) cho người dùng chia sẻ hoặc quay lại được kết quả (báo cáo Bảng 5.27).
- **Gọi API** qua hook trong `src/api` (`useProducts`, `useRecommendations`…). Không gọi axios trực tiếp trong component. Lỗi luôn là `ApiError`, có sẵn `status`, `code`, `message`, `fieldErrors` và `retryAfter` (khi bị 429).
- **Quy tắc hiển thị nghiệp vụ** đã chốt trong báo cáo:
  - Khía cạnh dưới 8 lượt nhắc: hiện "chưa đủ dữ liệu thống kê" kèm số lượt, không hiện tỉ lệ (`enough_data = false`).
  - Nhãn dưới ngưỡng tin cậy τ: hiện "chưa chắc chắn" (`below_tau`).
  - Mọi con số khen hoặc chê phải truy về được đánh giá gốc.
  - Phải ghi rõ trên giao diện rằng danh mục là dữ liệu mô phỏng (mục 4.1.4).

## Hợp đồng API

Kiểu dữ liệu Giai đoạn 1 đang viết tay theo báo cáo Bảng 5.42, nằm ở `src/api/types.ts`. Khi backend chạy được thì chạy `npm run gen:api` để sinh kiểu từ OpenAPI rồi thay dần.

- Mọi đường dẫn có tiền tố `/api/v1`. Token JWT gửi trong `Authorization: Bearer …`.
- Tham số mảng gửi dạng lặp khóa: `?aspects=BATTERY&aspects=CAMERA`. Đây là cách FastAPI đọc `list[str]`. Client đã cấu hình sẵn.
- Lỗi theo cấu trúc `{ code, message, details }` (mục 5.3.7). Client cũng đọc được dạng `{ detail: [...] }` mặc định của FastAPI, phòng khi backend chưa bọc lỗi.

`src/api/api.contract.test.ts` chạy các test case TC-xx của báo cáo qua client. Đổi hợp đồng API thì sửa đồng thời ba chỗ: `types.ts`, `mocks/handlers.ts` và test.

## Cần chốt với nhóm

1. **Vai trò "Nhân viên bán hàng"**: MH-12 và MH-13 có khu Bán hàng với vai trò này, nhưng báo cáo chỉ có 4 vai trò (`buyer`, `category_manager`, `cs_agent`, `admin`) và giao xử lý đơn (B7, UC27) cho CSKH. Hiện CSKH đang được vào khu Bán hàng. Nếu thêm vai trò, chỉ cần sửa `src/constants/roles.ts`.
2. **Trường `brand` trong `GET /products`**: Bảng 5.42 chỉ ghi "brand". Frontend đang giả định là object `{ id, name }`.
3. **Trường thiết kế cần nhưng Bảng 5.42 chưa có** (đánh dấu `[ĐỀ XUẤT]` trong `types.ts`):
   - `in_stock` và `is_new` cho nhãn "Hết hàng" và "Mới" (MH-01, MH-02)
   - `aspect_scores` trong gợi ý, để vẽ thanh điểm từng khía cạnh (MH-03)
   - `size` trong phản hồi phân trang
4. **Tên người viết đánh giá**: MH-02 hiện tên viết tắt ("Trần Minh K.") cho đánh giá do người mua viết. Đánh giá từ UIT-ViSFD thì không có tên (báo cáo mục 4.1.4). Cần thống nhất backend trả trường nào.
5. **Endpoint Giai đoạn 2**: Phụ lục C trong báo cáo còn trống.

## Docker

`Dockerfile` build bản production rồi phục vụ bằng nginx. `docker/nginx.conf` chuyển `/api/` sang service `api:8000`. Đây là container `frontend` trong docker-compose chung của hệ thống (báo cáo Hình 5.13).

```bash
docker build -t aspectra-frontend .
```
