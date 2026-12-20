# Aspectra: Frontend

Website bán lẻ điện thoại có đủ chu trình mua bán: chọn hàng, đặt hàng, thanh toán, nhận hàng, đánh giá. Cảm xúc của khách hàng ở từng khía cạnh (pin, camera, hiệu năng…) được trích tự động từ đánh giá tiếng Việt và dùng để gợi ý sản phẩm, kèm giải thích dẫn về đánh giá gốc.
Đây là repo giao diện React của đồ án chuyên ngành (GVHD: PGS.TS Võ Thị Ngọc Châu). Backend dùng FastAPI và PostgreSQL, mô hình PhoBERT.

- **Ghi chép của nhóm** (tiến độ, quyết định, đối chiếu backend, chỗ báo cáo cần sửa): repo riêng `Aspectra-ui-context`, đặt ở `docs/context/Aspectra-ui-context`, chỉ giữ trên máy (không commit vào repo này, không đẩy lên GitHub). Đọc `README.md` và `FE_01_BOI_CANH.md` của repo đó trước.
- Báo cáo gốc: v4.10.17, toàn văn ở `DACN_04_BAO_CAO.md` của [`Aspectra-context`](https://github.com/SUCA-Team/Aspectra-context) (clone vào `docs/context`). Bản PDF cũ ở `docs/report/` không được commit.
- Thiết kế: `docs/design/aspectra-ui-board.html` (23 màn hình, 24 board)
- Bản đồ màn hình (route, use case, API, trạng thái): [`docs/SCREENS.md`](docs/SCREENS.md)
- Chỗ board thiết kế còn lệch báo cáo: [`docs/DESIGN-SYNC.md`](docs/DESIGN-SYNC.md)
- So sánh với CellphoneS và tính năng nên thêm: [`docs/SO-SANH-CELLPHONES.md`](docs/SO-SANH-CELLPHONES.md)
- Nguồn ảnh sản phẩm và lưu ý bản quyền: [`docs/ANH-SAN-PHAM.md`](docs/ANH-SAN-PHAM.md)
- Số đo Lighthouse, kích thước gói JavaScript, kiểm tràn ngang (báo cáo mục 7.1) và cách đo lại: [`docs/DO-LUONG.md`](docs/DO-LUONG.md), mã đo ở `scripts/do-luong/`

## Phạm vi

Theo báo cáo (Bảng 4.6, 5.52), **Giai đoạn 1 gồm 20 màn hình**:

- Khu mua sắm: MH-01 → MH-05
- Khu tài khoản người mua: MH-06 → MH-11 (giỏ hàng, đặt hàng, thanh toán, đơn hàng, viết đánh giá)
- Khu bán hàng: MH-12, MH-13
- Khu ngành hàng: MH-15 → MH-17 (MH-15 chưa có cảnh báo và kết xuất)
- Tra cứu đánh giá: MH-18
- Khu quản trị hệ thống: MH-21 → MH-23
- Ngoài báo cáo: Liên hệ (`/contact`), Đã lưu (`/saved`)

Giai đoạn 2 gồm MH-14, MH-19, MH-20, cùng cảnh báo và kết xuất trên MH-15, so sánh sản phẩm và lưu tiêu chí ưu tiên. Mỗi tính năng có một cờ trong `src/config/features.ts`. Hiện hai cờ đang bật: `moderation` (MH-19 hàng đợi sàng lọc và mục phản hồi dịch vụ trên MH-02) và `compare` (so sánh sản phẩm ở `/compare`), đều đã làm xong trên mock. Backend chưa có các API này thì tắt cờ, mọi lối vào tự ẩn.

## Chạy dự án

Cần Node 22.22 trở lên.

```bash
npm install
cp .env.example .env.local     # mặc định đang bật mock API
npm run dev                    # http://localhost:5173
```

Khi `VITE_ENABLE_MOCKS=true`, app không cần backend. Mọi lệnh gọi `/api/v1` được MSW giả lập theo đúng đặc tả: tồn kho, trạng thái đơn, thanh toán giả lập, phân quyền và mã lỗi. Dữ liệu mock (giỏ, đơn, phiên đăng nhập) được giữ khi tải lại trang (F5) cho tới khi đóng tab. Trang `/dev/screens` có nút về dữ liệu mẫu ban đầu, nút **Nạp dữ liệu demo** (đơn ở đủ trạng thái và một đánh giá của người mua) và đăng nhập nhanh theo vai trò.

Mục lục mọi màn hình (chỉ có khi dev): http://localhost:5173/dev/screens

Trên Windows, nếu trang trắng và Console báo `Invalid hook call`: thư mục đang mở với ổ đĩa viết thường (`e:\…`, hay gặp ở Git Bash) nên Vite nạp hai bản React. Mở PowerShell, `Set-Location "E:\…\Aspectra-ui"` với chữ ổ đĩa viết hoa, rồi chạy lại `npm run dev`.

### Thử trên điện thoại

Điện thoại không cần mã nguồn: máy tính chạy server, điện thoại mở trang qua mạng Wi-Fi chung.

1. Máy tính và điện thoại vào cùng một mạng Wi-Fi.
2. Trên máy tính chạy `npm run dev -- --host`. Vite in thêm các dòng `Network: http://…:5173/`; chọn dòng ghi `Wi-Fi`, ví dụ `http://192.168.2.4:5173/`.
3. Mở địa chỉ đó trên trình duyệt của điện thoại. Mock vẫn chạy: địa chỉ mạng nội bộ không phải HTTPS nên trình duyệt không cho service worker, MSW tự chuyển sang chế độ dự phòng (Console ghi `Mocking enabled (fallback mode)`). `/dev/screens` dùng được để đăng nhập nhanh và nạp dữ liệu demo.
4. Điện thoại không vào được: Windows Firewall phải cho Node.js nhận kết nối (lần đầu chạy `--host`, Windows hỏi thì chọn Allow, đúng loại mạng Public hoặc Private đang dùng). Một số Wi-Fi công cộng, ký túc xá chặn các máy kết nối với nhau; khi đó cho máy tính bắt điểm phát Wi-Fi của chính điện thoại rồi làm lại bước 2.
5. Vì địa chỉ đó là `http` thường, trình duyệt tắt các API chỉ dành cho HTTPS (`crypto.randomUUID`, `navigator.clipboard`, service worker). Mã giao diện không được gọi thẳng các API này mà không có đường lui: khóa chống trùng khi đặt hàng tự tạo bằng `crypto.getRandomValues` (`createIdempotencyKey` ở `src/api/orders.ts`). Nút sao chép ở trang Liên hệ không chép được qua địa chỉ này nhưng không làm hỏng trang.
6. Soát lại trên điện thoại bằng `scripts/do-luong/dien-thoai.js` (cách chạy ở `docs/DO-LUONG.md` mục 3).

### Nối backend thật

1. Chạy backend `Aspectra-core` theo README của repo đó. Docker Compose của backend dựng cả container frontend từ thư mục `Aspectra-ui` nằm cạnh (http://localhost:8080); khi sửa giao diện thì chạy thêm `npm run dev` theo các bước dưới để tải lại tức thì.
2. `.env.local` đặt `VITE_ENABLE_MOCKS=false`; proxy `/api` của Vite chuyển tới `VITE_API_PROXY_TARGET` (mặc định `http://localhost:8000`). Máy đã có chương trình khác ở cổng 8000 thì chạy backend ở cổng khác (`BACKEND_PORT=8010` trong `infra/.env` của `Aspectra-core`) và đặt `VITE_API_PROXY_TARGET=http://localhost:8010`. Đăng nhập bằng tài khoản của backend (`@aspectra.vn`), không dùng tài khoản mock.
3. Phần backend chưa có tự ẩn khỏi giao diện theo `src/config/backend.ts`. Từ 18/12/2026 backend có đủ Giai đoạn 1 nên mọi cờ Giai đoạn 1 đã bật; ba cờ còn tắt là phần Giai đoạn 2 (liên hệ, hàng đợi sàng lọc, phản hồi dịch vụ).
4. Backend đổi API thì chạy `npm run gen:api` (backend phải đang chạy) để sinh lại `src/api/schema.gen.ts`, rồi `npm run typecheck`: `tsc` chỉ ra chỗ lệch trong `src/api/adapters.ts`. Lệnh lấy địa chỉ backend từ `VITE_API_PROXY_TARGET` như proxy; muốn chỉ định thẳng thì `npm run gen:api -- http://localhost:8010`.
5. Kiểm lớp API với backend thật: `LIVE_PASSWORD=<mật khẩu chung của tài khoản mẫu> npm run test:live` (backend không ở cổng 8000 thì thêm `LIVE_API=http://localhost:8010/api/v1`). Bộ này đăng nhập bằng 5 tài khoản `seed-users` của backend và đi qua các luồng Giai đoạn 1 (đặt hàng, giao, hoàn tiền, viết đánh giá, sửa sản phẩm, nhập hàng…), nên **ghi dữ liệu**: chỉ chạy trên CSDL thử, ví dụ bản sao `aspectra_loadtest` của Aspectra-core (`backend/loadtest/README.md`).

Tầng API gồm ba lớp: `schema.gen.ts` (sinh từ OpenAPI của backend), `wire.ts` (dữ liệu đúng như backend gửi, kèm trường đề xuất BE-xx backend chưa có) và `adapters.ts` (đổi sang kiểu của giao diện trong `types.ts`). Mock trong `src/mocks` trả đúng cấu trúc của `wire.ts`, nên test kiểm luôn hợp đồng với backend.

Tài khoản mẫu, dùng chung mật khẩu `matkhau123`:

| Email                   | Vai trò             | Vào được                                          |
| ----------------------- | ------------------- | ------------------------------------------------- |
| `buyer@aspectra.test`   | Người mua           | Mua sắm, tài khoản người mua                      |
| `buyer2@aspectra.test`  | Người mua (thứ hai) | Như trên; dùng để thử hai người cùng đặt món cuối |
| `banhang@aspectra.test` | Nhân viên bán hàng  | Khu bán hàng (`/sales`)                           |
| `quanly@aspectra.test`  | Quản lý ngành hàng  | Khu ngành hàng (`/category`)                      |
| `cskh@aspectra.test`    | Chăm sóc khách hàng | Khu CSKH (`/cs`)                                  |
| `cskh2@aspectra.test`   | CSKH (thứ hai)      | Như trên; dùng để thử hai người cùng hàng đợi     |
| `admin@aspectra.test`   | Quản trị hệ thống   | Khu quản trị (`/admin`)                           |

Để nối backend thật: đặt `VITE_ENABLE_MOCKS=false` và cho `VITE_API_PROXY_TARGET` trỏ tới FastAPI (mặc định `http://localhost:8000`).

## Scripts

| Lệnh                     | Việc                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| `npm run dev`            | Chạy dev server                                                                                  |
| `npm run build`          | Kiểm tra kiểu rồi build ra `dist/` (không chứa code mock)                                        |
| `npm run typecheck`      | Chỉ kiểm tra kiểu (TypeScript 7)                                                                 |
| `npm run lint`           | oxlint                                                                                           |
| `npm run format`         | Prettier, tự sắp xếp class Tailwind                                                              |
| `npm test`               | Vitest: test hợp đồng API theo test case của báo cáo, smoke test mọi route theo vai trò          |
| `npm run gen:api`        | Sinh kiểu TypeScript từ `<VITE_API_PROXY_TARGET>/api/v1/openapi.json` ra `src/api/schema.gen.ts` |
| `npm run design:extract` | Tách board thiết kế thành từng màn trong `docs/design/screens/`                                  |
| `npm run docs:screens`   | Sinh lại `docs/SCREENS.md` từ `src/app/screens.ts`                                               |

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
  config/         biến môi trường, cờ tính năng Giai đoạn 2, ngành hàng của menu danh mục,
                  kênh liên hệ của nút Liên hệ
  constants/      khía cạnh, cực cảm xúc; vai trò, quyền vào khu; trạng thái đơn, thanh toán, tồn kho;
                  trạng thái và thao tác của hàng đợi sàng lọc
  layouts/        ShopLayout (mua sắm, tài khoản), StaffLayout (bốn khu nhân viên)
  lib/            định dạng, sắp xếp, phân trang, lăn chuột lướt ngang, hiệu ứng kính
  mocks/          db.ts (kho dữ liệu), routes/ (handler theo khu), dữ liệu mẫu
  pages/          mỗi màn một file: shop/ sales/ category/ cs/ admin/, cùng TermsPage
  stores/         Zustand (phiên đăng nhập, sản phẩm đã lưu, máy đang so sánh)
  styles/         index.css: token và lớp component (.btn, .chip, .pill, .insufficient…)
  test/           setup và helper cho Vitest
public/products/  ảnh sản phẩm
public/fonts/     Be Vietnam Pro tự phục vụ (woff2) và giấy phép OFL.txt
docs/             thiết kế, SCREENS.md, DESIGN-SYNC.md, ANH-SAN-PHAM.md, SO-SANH-CELLPHONES.md,
                  DO-LUONG.md; context/ chứa hai repo ghi chép riêng, không commit ở đây
scripts/          sinh tài liệu, dữ liệu mock; do-luong/: đo Lighthouse, gói JS, tràn ngang
docker/           cấu hình nginx cho container frontend
```

Đủ 20 màn Giai đoạn 1 và MH-19 đã có giao diện thật. Hai màn Giai đoạn 2 còn lại (MH-14, MH-20) vẫn hiển thị `ScreenPlaceholder`, liệt kê thành phần, trạng thái, endpoint và chỗ board còn lệch. Làm xong màn nào thì đổi `status` của màn đó trong `src/app/screens.ts`.

Thành phần dùng chung nằm ở `src/components/`:

- `product/`: thẻ sản phẩm, ngăn xem nhanh khía cạnh, ảnh minh họa, nút thêm vào giỏ, khối cam kết, phản hồi dịch vụ.
- `home/`: banner theo nhu cầu, bảng xếp hạng, kệ gợi ý theo túi tiền.
- `aspects/`, `review/`: biểu đồ và biểu tượng khía cạnh, mục đánh giá, tóm tắt đơn liên quan.
- `moderation/`: chi tiết và biểu mẫu xử lý của hàng đợi sàng lọc.
- `orders/`: nhãn trạng thái, dòng thời gian, hộp hủy đơn.
- `shop/`: menu danh mục, thanh tiến trình mua hàng, tổng đơn, QR minh họa.
- `ui/`: ô nhập, chân danh sách (`ListFooter`), ô sắp xếp (`SortBar`), tiêu đề cột sắp xếp (`SortableTh`), bộ chọn số lượng, sao, hộp lỗi.

## Thử nhanh trên trình duyệt

Chạy `npm run dev` rồi mở http://localhost:5173, đăng nhập bằng tài khoản mẫu ở trên.

| Vai trò            | Luồng nên thử                                                                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Khách              | Trang chủ lọc và sắp xếp; dừng chuột trên thẻ để xem nhanh khía cạnh; lăn chuột trên kệ túi tiền; chi tiết sản phẩm, bấm một khía cạnh để lọc đánh giá; gợi ý theo khía cạnh; so sánh ba máy; lưu sản phẩm; gõ ô tìm kiếm để xem gợi ý; phân tích tức thời; trang liên hệ |
| Người mua          | Thêm vào giỏ → đặt hàng COD hoặc trực tuyến → thanh toán giả lập → kết quả; đơn hàng của tôi, hủy đơn; viết đánh giá khi đơn đã giao                                                                                                                                      |
| Nhân viên bán hàng | Xác nhận → đang giao → đã giao; hủy đơn có lý do; đánh dấu đã hoàn tiền cho đơn trực tuyến bị hủy                                                                                                                                                                         |
| Quản lý ngành hàng | Ma trận điểm chê, bấm ô để xem đánh giá; thêm, sửa sản phẩm, điều chỉnh tồn kho                                                                                                                                                                                           |
| CSKH               | Tra cứu đánh giá theo khía cạnh, cực, độ tin cậy; mở tóm tắt đơn; chuyển đánh giá vào hàng đợi; hàng đợi sàng lọc: nhận, sửa nhãn, duyệt, chuyển bộ phận, từ chối. Mở `cskh2` ở cửa sổ ẩn danh để thấy mục người khác đang giữ                                            |
| Quản trị           | Tạo nhân viên, khóa tài khoản, xem nhật ký; khôi phục phiên bản; duyệt mô hình → duyệt công bố; đổi lịch chạy                                                                                                                                                             |

Muốn thử viết đánh giá thì đơn phải ở trạng thái "đã giao": nạp dữ liệu demo ở `/dev/screens`, hoặc đăng nhập `banhang@aspectra.test` rồi chuyển đơn qua từng bước. Dữ liệu được giữ khi tải lại trang; nút về dữ liệu mẫu nằm ở `/dev/screens`.

## Quy ước

- **Thiết kế**: làm theo báo cáo (mục 5.3.8, Bảng D.1, Bảng 5.52); giao diện chi tiết lấy từ board. Chỗ board lệch thì làm theo báo cáo và xem `docs/DESIGN-SYNC.md`. Token nằm trong `src/styles/index.css`:
  - Be Vietnam Pro, nội dung 14px, tiêu đề `.h1` / `.title-page` (20–26px).
  - Nút và ô nhập bo 8px, cao 40px (`h-ctl`); dưới 768px tự lên 44px cho vùng chạm.
  - Khung nội dung 1.200px (`.ctn`), giá màu đỏ (`.price`).
  - Màu theo theme Sao vàng (khác D.1, xem mục A của `docs/DESIGN-SYNC.md`): vàng chỉ làm nền, chữ trên vàng dùng `on-sun`.
  - Không viết thẳng mã màu vào component.
- **Ghi chú giả lập**: màn nghiệp vụ, kể cả MH-08 và chân trang, không ghi "giả lập" hay "mô phỏng" (v4.10.9 mục 4.1.4, chốt 02/12). Tính chất mô phỏng chỉ công bố ở trang `/terms`.
- **Mỗi màn gắn `data-screen="MH-xx"`** ở phần tử gốc. Smoke test dựa vào thuộc tính này để kiểm tra route và phân quyền.
- **Chỉ hiện thao tác hợp lệ**: dùng `BUYER_CANCELLABLE`, `STAFF_NEXT_STATUS`, `can_review`… Các bước có hậu quả lớn luôn có bước xác nhận: hủy đơn, ngừng kinh doanh, khóa tài khoản, duyệt mô hình, duyệt công bố. Hủy đơn bắt buộc nêu lý do.
- **Thông báo lỗi** lấy từ `describeError(error)` theo Bảng C.2, gồm thông điệp và `action` (sửa trường, về giỏ, tải lại…). Không tự viết chữ trong component.
- **Trạng thái lọc, sắp xếp, trang** để trên URL (`useSearchParams`, `useListParams` trong `src/lib/use-list.ts`).
- **Danh sách**: danh sách nào cũng dùng `ListFooter` (phân trang, chọn số dòng). Danh sách của nhân viên thêm `SortBar`, và `SortableTh` nếu là bảng. API chia trang ở máy chủ thì gửi `sort_by`, `order` (BS-42); API trả trọn danh sách thì dùng `pageRows`.
- **Thanh dính đáy** (khu mua sắm): đặt vào khung `BottomDock` qua `useDockSlot` rồi `createPortal`, không tự `fixed` để khỏi che nhau. Cần biết đã cuộn qua một phần tử thì dùng `usePosition` (IntersectionObserver bỏ sót khi trang nhảy thẳng).
- **Khối kính**: `.sunlit` (nền) và `.glass` (tấm kính) kèm `trackGlare`; chỉ dùng khi phía sau có chi tiết để nhìn xuyên qua, chữ trên kính dùng màu `ink`.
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
- `POST /orders` đặt cả giỏ; kèm `items` (mua ngay, đặt lại đơn) thì chỉ đặt các dòng đó và giữ nguyên giỏ (BS-45, `src/lib/checkout.ts`). Yêu cầu mang tiêu đề `Idempotency-Key`. Tạo khóa một lần khi vào trang đặt hàng bằng `createIdempotencyKey()`, giữ nguyên khi người dùng bấm lại.
- Tham số mảng gửi dạng lặp khóa: `?aspects=BATTERY&aspects=CAMERA`, đúng cách FastAPI đọc `list[str]`.
- Lỗi theo cấu trúc `{ code, message, details }` (mục 5.3.7), mã lỗi theo Bảng C.2. Đơn của người khác trả 404, không phải 403.
- Phân trang: `page` từ 1, `size` mặc định 20 (đánh giá: 10), tối đa 50; phản hồi gồm `items, page, size, total`.

Test hợp đồng nằm ở `src/api/*.test.ts` và chạy test case của báo cáo qua client và mock:

| File                     | Test case                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `api.contract.test.ts`   | TC-01 → TC-28; quy ước phân trang, Bảng C.2                                             |
| `api.commerce.test.ts`   | TC-29 → TC-46; hoàn tiền, sắp xếp đơn, thanh toán giả lập                               |
| `api.admin.test.ts`      | TC-48 → TC-59; CSKH xem đơn, nhật ký, khôi phục mô hình, lịch chạy                      |
| `api.moderation.test.ts` | UC17: vòng đời hàng đợi sàng lọc, hai người cùng xử lý, phản hồi dịch vụ (BS-43, BS-44) |

Riêng TC-21 → TC-23 và TC-47 kiểm thử mô hình và lượt batch, thuộc backend.

Đổi hợp đồng API thì sửa đồng thời ba chỗ: `types.ts`, `mocks/routes/*` và test.

**Cách làm việc:** xong phần nào thì commit phần đó, kèm cập nhật tài liệu trong cùng lần làm: `TIEN_DO.md` của `Aspectra-ui-context` (luôn luôn, commit ở repo đó), `src/app/screens.ts` rồi `npm run docs:screens` (đổi màn), `docs/DESIGN-SYNC.md` (lệch board), `THAY_DOI_CAN_DUA_VAO_BAO_CAO.md` và `DOI_CHIEU_BACKEND.md` của `Aspectra-ui-context` (báo cáo hoặc API còn thiếu), README (đổi cách chạy, cấu trúc, quy ước).

Test giao diện của từng màn nằm cạnh trang (ví dụ `src/pages/shop/HomePage.test.tsx`). Các test này dựng cả app trên mock bằng `renderAt(path)` trong `src/test/render-app.tsx`, rồi bấm và kiểm tra như người dùng.

## Thiết kế và các chỗ báo cáo còn thiếu

- **Báo cáo là nguồn chuẩn**, từ 14/12/2026 là bản v4.10.17; board lệch thì board sửa. Phần board còn lệch nằm ở [`docs/DESIGN-SYNC.md`](docs/DESIGN-SYNC.md).
- **Chỗ báo cáo còn thiếu** (mã BS-xx dùng trong chú thích code) nằm ở `THAY_DOI_CAN_DUA_VAO_BAO_CAO.md` của `Aspectra-ui-context`; việc backend cần làm (BE-xx) ở `DOI_CHIEU_BACKEND.md` cùng repo.
- Chỗ báo cáo chưa nói rõ cấu trúc được đánh dấu `[GIẢ ĐỊNH]` trong `src/api/types.ts`. Khi báo cáo chốt khác đi, sửa `types.ts`, `mocks/routes/*` và test.

## Docker

`Dockerfile` build bản production rồi phục vụ bằng nginx. Đây là container `frontend`, một trong ba container của hệ thống (frontend, backend, db; báo cáo mục 5.3.1). Nginx chuyển `/api/` tới `API_UPSTREAM`, mặc định `http://backend:8000`.

```bash
docker build -t aspectra-frontend .
docker run -p 8080:80 -e API_UPSTREAM=http://backend:8000 aspectra-frontend
```
