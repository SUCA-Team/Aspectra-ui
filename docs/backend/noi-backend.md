# Nối với backend

Dành cho phía frontend: backend đang có gì, chạy thế nào, và phải sửa những gì khi nối. Bản gửi backend: [`gui-backend.md`](gui-backend.md).

Đọc ngày 01/12/2026 tại [`Aspectra-core`](https://github.com/SUCA-Team/Aspectra-core) `29676c8` và [`Aspectra-context`](https://github.com/SUCA-Team/Aspectra-context) `ac16b84`. Chưa chạy thật hai bên với nhau.

## Ai giữ gì

| Repo | Nội dung | Người |
|---|---|---|
| `Aspectra-core/backend` | FastAPI, Python 3.12, ba tầng router → service → repository, SQLAlchemy async, Alembic, PostgreSQL 16 | Duy |
| `Aspectra-core/ml` | Gói `aspectra_ml`: tiền xử lý và `AcsaPredictor.predict(texts)` | Khoa (mô hình), Duy (khung) |
| `Aspectra-context` | Bối cảnh, quyết định, toàn văn báo cáo v4.10.9 (`DACN_04`), tiến độ, thay đổi cần đưa vào báo cáo | Duy |
| `Aspectra-ui` | Giao diện | Huy |

Frontend chỉ nói chuyện với backend. Mô hình chạy trong tiến trình backend: `/analyze` gọi trực tiếp, batch chạy nền và ghi số liệu theo lượt. Mọi số liệu khía cạnh, gợi ý trên giao diện đọc từ **lượt đã công bố**.

**Mô hình hiện là bản giả** (`ACSA_PREDICTOR=stub`, dò từ khóa, độ tin cậy sinh từ hàm băm). Tỉ lệ khen chê lấy từ API lúc này không có ý nghĩa, đừng chụp ảnh đưa vào báo cáo. Bản PhoBERT chờ Khoa giao thư mục mô hình.

## Backend đã có gì

34 điểm cuối: danh mục và gợi ý (7), `/analyze`, xác thực (4), giỏ hàng, đặt hàng, thanh toán, đơn của tôi (10), tài khoản (3), batch (8), theo dõi mô hình (1). Chưa có: UC10, UC12, UC15, UC16, UC22, UC28, phần còn lại của UC20, và mọi thứ của Giai đoạn 2.

| Màn | Nối được chưa |
|---|---|
| MH-01 → MH-06, MH-08 → MH-10 | Được, sau khi chuyển đổi dữ liệu |
| MH-07 | Đặt cả giỏ: được. **Mua ngay, Đặt lại đơn: chưa**, phải chờ BE-01 |
| MH-21 | Danh sách, tạo, khóa, đổi vai trò: được. Nhật ký thao tác: chưa |
| MH-23 | Chạy, lịch, khác biệt, công bố: được. Điểm duyệt 1: chưa |
| MH-11 → MH-13, MH-15 → MH-19, MH-22 | Chưa có API |

## Chạy backend trên máy

Cần Docker Desktop đang chạy. Các lệnh dưới dùng Git Bash, rút từ README của repo đó, chưa chạy thử trên máy này.

Trên Windows phải clone với `core.autocrlf=input`: để mặc định thì `docker-entrypoint.sh` thành CRLF (đã thấy khi clone) và container backend sẽ không khởi động được (BE-28).

```bash
git clone -c core.autocrlf=input https://github.com/SUCA-Team/Aspectra-core.git && cd Aspectra-core
cp infra/env.example infra/.env     # sửa POSTGRES_PASSWORD, JWT_SECRET
mkdir -p data/raw/download data/raw/visfd
curl -sSfL -o data/raw/download/UIT-ViSFD.zip \
  https://raw.githubusercontent.com/LuongPhan/UIT-ViSFD/4b11ec2e4e97839600e6035b49d1645c79023354/UIT-ViSFD.zip
unzip -o data/raw/download/UIT-ViSFD.zip -d data/raw/visfd
docker compose -f infra/docker-compose.yml up -d --build --wait

c() { docker compose -f infra/docker-compose.yml exec backend python -m app.cli "$@"; }
c seed-reference
c load-catalog
c create-admin --email admin@aspectra.vn --full-name "Quản trị hệ thống"
c seed-users
```

Sau đó đăng nhập quản trị, gọi `POST /api/v1/admin/runs` với `{"scope":"new"}` để có lượt công bố đầu tiên; chưa có thì mọi khía cạnh đều 0 lượt nhắc.

Phía frontend: `.env.local` đặt `VITE_ENABLE_MOCKS=false`. Backend không bật CORS, phải đi qua proxy `/api` của Vite (đã cấu hình) hoặc nginx.

- OpenAPI ở `/api/v1/openapi.json`. `npm run gen:api` đang trỏ `/openapi.json` nên sẽ lỗi 404, cần sửa.
- Tài khoản mẫu của backend dùng đuôi `@aspectra.vn`: `banhang`, `nganhhang`, `cskh`, `nguoimua`. Tài khoản mock `@aspectra.test` bị từ chối 422, vì backend không nhận tên miền `.test` (đã thử bằng `EmailStr`).

## Nối thẳng thì hỏng ở đâu

Chưa chuyển đổi dữ liệu mà tắt mock thì:

| Chỗ | Hỏng thế nào |
|---|---|
| `src/api/errors.ts` | Backend bọc lỗi trong `error`, nên mọi mã lỗi thành `HTTP_409`, `HTTP_422`… Mất hết xử lý riêng: hết hàng, email trùng, sai mật khẩu |
| `HomeBanner.tsx:19`, `RankingBoard.tsx:37` | `recs.data.items` không có (backend trả mảng), trang chủ lỗi khi render |
| `ProductDetailPage.tsx:177` | `product.images` không có, MH-02 lỗi khi render |
| Thông số máy | Hiện khóa thô `man_hinh`, `ram_gb` |
| `CheckoutPage` | Mua ngay đặt cả giỏ; thanh toán trực tuyến chuyển tới `/thanh-toan/{id}` là trang không tồn tại |
| `CheckoutPage` | Hết hàng hiện chữ tiếng Anh "requested 2, available 0" |
| `AnalyzePage.tsx:71` | Không nhận ra `TOO_MANY_REQUESTS`, không đếm ngược |
| MH-02, phản hồi dịch vụ | `target` bị bỏ qua, mục này lặp lại đánh giá sản phẩm |
| MH-21 | Bấm sắp xếp cột không có tác dụng |
| MH-23 | Lưu lịch bị 422 vì thiếu `interval_days`, `run_time`; danh sách lượt lỗi vì backend phân trang |

## Việc của frontend

| # | Việc | Ghi chú |
|---|---|---|
| N-01 | Lớp chuyển đổi dữ liệu trong `src/api` theo bảng mục 5 của `gui-backend.md`; component giữ nguyên | Mock đổi sang trả đúng cấu trúc của backend, để test kiểm được hợp đồng thật. `avg_star` là null khi chưa có đánh giá |
| N-02 | Đọc lỗi dạng `{error: {code, message, fields}}`; thêm `TOO_MANY_REQUESTS`, `PUBLISH_PENDING`, `NO_ACTIVE_MODEL`, `ROLE_NOT_ALLOWED`, `CHECKOUT_RETRY`; `PRODUCT_UNAVAILABLE` là 409 | Hết hàng lúc đặt: dùng `message`, không ghép `fields` |
| N-03 | Danh mục 30 máy theo backend, giữ ảnh 7 máy Nhóm A; nhãn tiếng Việt cho thông số | Chờ chốt Q2 |
| N-04 | Tắt `PHASE2.moderation`, ẩn Mua ngay, Đặt lại đơn, trang Liên hệ khi backend chưa có | Cờ riêng cho từng phần |
| N-05 | MH-23: chu kỳ lịch theo ngày, tiến độ `processed`/`total`, các mã lỗi mới, kết quả bootstrap ở điểm duyệt 1 | v4.10.9 |
| N-06 | MH-22: biểu đồ chỉ số theo dõi qua các lượt (giá trị, nền, ngưỡng, cờ, "chưa đủ mẫu"), mốc 780, ngưỡng 150 ms và 17,73–27,73% | `GET /admin/models/{id}/monitoring` đã có |
| N-07 | MH-08 và chân trang: bỏ chữ "giả lập", đổi tên hai nút | Chờ chốt Q4 |
| N-08 | MH-03: theo quy tắc "chưa đủ dữ liệu" và thứ tự bằng điểm đã chốt | Chờ Q6 |
| N-09 | Sửa `gen:api`, tài khoản đăng nhập nhanh ở `/dev/screens` | |
| N-10 | Nhãn nhật ký MH-21 theo mã của backend (`user.update`, `run.start`, `batch.schedule_update`…) | Chờ BE-22 |

## BS-01 → BS-27 so với backend

Bản 22:30 ghi đã bổ sung cả 27 mục, nhưng v4.10.9 không có. Một số mục backend tự làm khi viết code:

| Trạng thái | Mục |
|---|---|
| Backend đã đáp ứng | BS-01, BS-04, BS-06, BS-07, BS-08, BS-11, BS-17; cũng đã có BS-29 và BS-36 |
| Có nhưng khác cấu trúc | BS-02 (đường dẫn), BS-03 (lịch sử thiếu người thực hiện), BS-05 (chi tiết có `stock`, `status`; thiếu `is_new`, `images`; thẻ thiếu `stock`), BS-09 (đánh giá mặc định 20 dòng), BS-18, BS-20 |
| Chưa có | BS-10, BS-12 → BS-16, BS-19, BS-22, BS-23 |
| v4.10.9 chọn khác | BS-21 (780 đánh giá, PSI 0,25), BS-27 (D.1, MH-08) |
| Chỉ là câu chữ, hình trong báo cáo, không kiểm ở code | BS-24, BS-25, BS-26 |
