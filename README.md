# Hệ thống theo dõi chỉ số chuyển đổi số cấp sở/ngành/địa phương (IS028)

Đồ án chuyên ngành — Phạm Mạnh Trí Huy (2280601221), lớp 23DTHA6, HUTECH.

## Mô tả

Ứng dụng web đưa quy trình đánh giá chỉ số chuyển đổi số lên một hệ thống: cơ quan chủ trì khai báo bộ chỉ số và mở kỳ, đơn vị nhập số liệu kèm minh chứng, chuyên viên thẩm định, hệ thống tự tính điểm và xếp hạng khi chốt kỳ. Phần mềm cài đặt theo báo cáo phân tích thiết kế của đề tài: 19 bảng (Bảng 3.6; ở bản báo cáo rút gọn 50 trang là Bảng 3.5), quy tắc nghiệp vụ BR01–BR25, ràng buộc RB01–RB20.

Bản này đã gồm **đợt 1 (luồng chính)** và **đợt 2** (nhập tài khoản bằng Excel, so sánh các kỳ, dashboard và xuất báo cáo): đủ 21 Use Case của báo cáo.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Giao diện | React 18, React Router, Vite |
| API | Node.js, Express, JWT, Multer (tải tệp), ExcelJS (đọc, ghi .xlsx) |
| CSDL | SQL Server (qua Knex + tedious) |
| Test | `node --test`, chạy trên SQLite tạm |

## Các bước chạy

Cần Node.js 22.x và SQL Server (bản Express hoặc Developer).

**Chạy nhanh trên Windows:** mở `start.bat` ở thư mục dự án. Lần đầu chạy, tệp sẽ cài các thư viện còn thiếu, tạo `.env` dùng SQLite và nạp dữ liệu mẫu nếu chưa có CSDL, sau đó mở API, giao diện và trình duyệt. Cần Node.js 22.x; nếu máy chưa có Node 22, `start.bat` tự tải bản portable vào `%LOCALAPPDATA%\IS028` (một lần, cần mạng, không cần quyền admin). Muốn nạp lại dữ liệu mẫu từ đầu, mở `reset-data.bat` (xóa toàn bộ dữ liệu hiện có). Để dừng ứng dụng, mở `stop.bat` (đóng cả API lẫn giao diện), hoặc tự đóng hai cửa sổ API và Giao diện.

**1. Chuẩn bị SQL Server**

- Tạo CSDL trống: `CREATE DATABASE IS028;`
- Bật đăng nhập SQL Server (Mixed Mode) và có một tài khoản SQL, ví dụ `sa`.
- Bật TCP/IP trong SQL Server Configuration Manager, cổng 1433, rồi khởi động lại dịch vụ SQL Server.

**2. Chạy API**

```bash
cd server
npm install
copy .env.example .env      # Linux/macOS: cp .env.example .env
# mở .env, điền DB_USER, DB_PASSWORD, JWT_SECRET
npm run db:migrate          # tạo 19 bảng
npm run db:seed             # dữ liệu mẫu
npm start                   # http://localhost:4000
```

Dùng SQL Server Express có tên instance thì đặt `DB_INSTANCE=SQLEXPRESS` và bật dịch vụ SQL Server Browser.

**3. Chạy giao diện**

```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

Muốn chạy một cổng duy nhất: `npm run build` trong `client`, sau đó `npm start` trong `server` sẽ phục vụ luôn giao diện tại http://localhost:4000.

**Chạy thử không cần SQL Server:** đặt `DB_CLIENT=sqlite` trong `.env` rồi chạy các lệnh như trên (dữ liệu nằm trong tệp `server/is028.sqlite`).

### Lệnh khác

| Lệnh (trong `server`) | Tác dụng |
|---|---|
| `npm test` | Chạy 92 test: logic tính điểm, luồng nghiệp vụ và bộ kiểm thử đa agent (xem mục [Kết quả kiểm thử](#kết-quả-kiểm-thử)) |
| `npm run db:reset` | Xóa hết bảng, tạo lại và nạp dữ liệu mẫu |
| `npm run db:sql` | Xuất script T-SQL tạo bảng ra `database/is028_sqlserver.sql` |
| `node src/seed-mo-rong.js` | Nạp thêm dữ liệu mẫu mở rộng (xem mục [Dữ liệu mẫu](#dữ-liệu-mẫu)) |
| `node src/xuat-du-lieu-sql.js` | Xuất dữ liệu của CSDL đang dùng thành script T-SQL `database/is028_du_lieu_mau.sql` |

### Kết quả kiểm thử

Chạy ngày 28/12/2026 với Node.js 22, SQLite tạm: **92 test, 82 đạt, 1 lỗi, 9 `todo`**.

- Test lỗi: gửi `MaDV` sai kiểu khi quản lý tài khoản, máy chủ trả 500 thay vì 422. Vì test này, `npm test` kết thúc với mã lỗi.
- 9 test `todo` ghi các lỗi đã biết, chưa sửa (BUG-01 đến BUG-07), xem `test-reports/TONG-HOP.md`.
- Mười test này thuộc phần danh mục và tài khoản. Các test tính điểm, nộp, thẩm định và chốt kỳ đều đạt.

## Tài khoản mẫu

Đăng nhập tại http://127.0.0.1:5173. Mật khẩu chung cho tất cả tài khoản mẫu là **`123456`**.

| Tên đăng nhập | Vai trò | Đơn vị |
|---|---|---|
| `admin` | Quản trị hệ thống | Sở Khoa học và Công nghệ |
| `chutri` | Cán bộ cơ quan chủ trì | Sở Khoa học và Công nghệ |
| `lanhdao` | Lãnh đạo | Sở Khoa học và Công nghệ |
| `dm_skhcn` | Cán bộ đầu mối | Sở Khoa học và Công nghệ |
| `dm_syt` | Cán bộ đầu mối | Sở Y tế |
| `dm_snv` | Cán bộ đầu mối | Sở Nội vụ |
| `dm_pa` | Cán bộ đầu mối | UBND Phường A |
| `dm_xb` | Cán bộ đầu mối | Xã B |
| `dm_dkc` | Cán bộ đầu mối | Đặc khu C |
| `td_skhcn` | Chuyên viên thẩm định | Sở Khoa học và Công nghệ |
| `td_syt` | Chuyên viên thẩm định | Sở Y tế |

## Dữ liệu mẫu

- Bộ chỉ số minh họa của Phụ lục B: 6 nhóm, 15 chỉ số CS01–CS15, đã ban hành.
- **Kỳ năm 2024** — đã chốt, 5 đơn vị (chưa có Đặc khu C). Làm kỳ trước để so sánh với kỳ năm 2025.
- **Kỳ quý 2 năm 2026** — đã chốt. Làm kỳ trước để so sánh với kỳ quý 3 sau khi chốt.
- **Kỳ năm 2025** — đã chốt. UBND Xã B dùng đúng số liệu Bảng B.2 và ra **81,76 điểm** như báo cáo.
- **Kỳ quý 3 năm 2026** — đang mở, đã qua hạn nộp: dùng thử thẩm định và chốt kỳ.
- **Kỳ quý 4 năm 2026** — đang mở, còn hạn: dùng thử nhập số liệu, đính kèm, gửi, gia hạn.

### Dữ liệu mở rộng (không bắt buộc)

Thêm 106 đơn vị giả lập cùng tài khoản đầu mối, và **Kỳ quý 1 năm 2026** đã chốt với đủ 112 đơn vị. Phần cơ bản có 1.053 hàng, sau khi nạp có 4.536 hàng (Phụ lục C của báo cáo).

- Trên Windows: chạy `start.bat` một lần để tạo CSDL, rồi mở `nap-du-lieu-lon.bat`. Tệp này chỉ thêm dữ liệu và không nạp lần hai.
- Trên SQL Server, dùng SSMS: tạo CSDL `IS028`, chạy `database/is028_sqlserver.sql` (tạo bảng), rồi chạy `database/is028_du_lieu_mau.sql` (đã gồm cả phần cơ bản và phần mở rộng).

### Gợi ý trình diễn

`dm_xb` nhập và gửi một chỉ số ở kỳ quý 4 → `td_skhcn` kết luận Chưa đạt kèm nhận xét → `dm_xb` xem thông báo, bổ sung, gửi lại → `td_skhcn` kết luận Đạt → `chutri` chốt kỳ quý 3 và xem xếp hạng.

## Hướng dẫn thao tác và demo

Kịch bản demo từng chức năng, kèm ý trong báo cáo mà mỗi bước chứng minh: xem [HUONG_DAN_DEMO.md](HUONG_DAN_DEMO.md).

Đối chiếu từng ràng buộc RB01–RB20 với nơi cài đặt trong code và test kiểm tra: xem [docs/DOI_CHIEU_RANG_BUOC.md](docs/DOI_CHIEU_RANG_BUOC.md).

Mẫu một quy trình trọn vẹn tự tạo từ đầu (bộ chỉ số, kỳ, số liệu, tệp minh chứng, bảng điểm tính tay để đối chiếu): xem [mau/MAU_QUY_TRINH.md](mau/MAU_QUY_TRINH.md).

## Cấu trúc thư mục

```
server/
  src/
    schema.js          19 bảng, ràng buộc mức CSDL, nâng cấp CSDL bản cũ
    seed.js            dữ liệu mẫu (tạo qua chính các hàm dịch vụ)
    seed-mo-rong.js    dữ liệu mẫu mở rộng: 106 đơn vị, kỳ quý 1 năm 2026
    xuat-du-lieu-sql.js  xuất dữ liệu thành script T-SQL
    lib/scoring.js     công thức tính điểm, xếp hạng, mức độ (hàm thuần)
    lib/dates.js       xử lý hạn đến 23:59:59 giờ Việt Nam
    services/          nghiệp vụ: bochiso.js, ky.js, baocao.js, tonghop.js, nhapexcel.js
    routes/            API: hethong.js, danhmuc.js, nghiepvu.js
    middleware/auth.js xác thực JWT, phân quyền theo vai trò
  test/                test tính điểm, luồng nghiệp vụ, nâng cấp CSDL
client/
  src/pages/           màn hình theo vai trò
database/
  is028_sqlserver.sql    script T-SQL tạo bảng (sinh tự động)
  is028_du_lieu_mau.sql  script T-SQL nạp dữ liệu mẫu đầy đủ (sinh tự động)
docs/
  DOI_CHIEU_RANG_BUOC.md  RB01–RB20 ↔ code ↔ test
```

## Đối chiếu Use Case

| Use Case | Trạng thái | Nơi cài đặt |
|---|---|---|
| 1.1 Quản lý tài khoản và phân quyền | Có | `routes/hethong.js`, `pages/QuanTri.jsx` |
| 1.2 Nhập tài khoản bằng Excel | Có | `services/nhapexcel.js`, `pages/QuanTri.jsx` |
| 1.3 Xem nhật ký | Có | `routes/hethong.js` |
| 1.4 Quản lý đơn vị | Có | `routes/danhmuc.js` |
| 1.5 Quản lý bộ chỉ số | Có | `services/bochiso.js`, `pages/BoChiSo.jsx` |
| 1.6 Quản lý loại minh chứng | Có | `routes/danhmuc.js` |
| 2.1 Mở kỳ, 2.2 Giao đơn vị | Có | `services/ky.js`, `pages/Ky.jsx` |
| 2.3 Gia hạn | Có | `services/ky.js` → `giaHan` |
| 2.4 Chốt kỳ | Có | `services/ky.js` → `chotKy` |
| 3.1 Nhập số liệu, 3.2 Đính kèm minh chứng | Có | `services/baocao.js`, `pages/BaoCao.jsx` |
| 3.3 Gửi báo cáo, 3.4 Bổ sung | Có | `services/baocao.js` → `guiBaoCao` |
| 4.1 – 4.4 Thẩm định | Có | `services/baocao.js`, `pages/ThamDinh.jsx` |
| 5.1 Theo dõi tiến độ và chậm hạn | Có | `services/ky.js` → `tienDo` |
| 5.2 So sánh các kỳ | Có | `services/tonghop.js` → `soSanh`, `pages/TongHop.jsx` |
| 5.3 Dashboard và xuất báo cáo | Có: biểu đồ, xếp hạng theo loại, bảng tổng hợp chung, xuất tệp Excel | `services/tonghop.js` → `dashboard`, `xuatExcel`; `pages/TongHop.jsx` |
| Thông báo trong ứng dụng (BR15) | Có, gồm nhắc sắp tới hạn và quá hạn | `services/common.js`, `services/ky.js` → `nhacHan` |

## Điểm khác so với báo cáo

- Tên bảng theo báo cáo đã sửa: `HOSODANHGIA` (khóa `MaHS`, trước là `GIAODONVI`/`MaGiao`) và `PHIEUTHAMDINH` (khóa `MaPhieuTD`, trước là `THAMDINH`/`MaTD`). CSDL tạo từ bản cũ tự nâng cấp khi chạy `start.bat`, giữ nguyên dữ liệu.

- Trạng thái và kiểu công thức lưu bằng mã không dấu (`NHAP`, `CHO_THAM_DINH`, `TY_LE`…), nhãn tiếng Việt hiển thị ở giao diện. Miền giá trị vẫn đúng RB01–RB03.
- Bảng `CHISO` thêm hai cột `KyHieu` (CS01…) và `DonViTinh` để hiển thị.
- `VAITRO.MaVaiTro` là mã chữ (`CHU_TRI`, `DAU_MOI`…).
- `KYDANHGIA.NgayChot` lưu ngày chốt dự kiến khi tạo kỳ, được ghi lại thành ngày chốt thực tế khi chốt.
- Báo cáo chỉ nêu công thức tỷ lệ cho chiều cao tốt. Với chiều thấp tốt, phần mềm tính: giá trị ≤ chỉ tiêu thì đủ điểm, lớn hơn thì điểm = chỉ tiêu ÷ giá trị × điểm tối đa.
- Tên năm mức độ (Yếu, Trung bình, Khá, Tốt, Xuất sắc) và ngưỡng là giá trị minh họa, sửa được khi tạo bộ chỉ số mới.
- Bậc điểm tính theo khoảng đóng hai đầu; mức độ tính điểm bằng biên dưới thuộc mức trên.

## Lưu ý

- Luồng nghiệp vụ đã được test tự động và chạy thử giao diện trên SQLite. Phần chạy với SQL Server chưa được chạy thử trong môi trường phát triển của đợt này; nếu gặp lỗi khi `db:migrate` hoặc `db:seed`, hãy gửi lại thông báo lỗi.
- Tài khoản mẫu dùng mật khẩu yếu, chỉ để trình diễn. Đổi `JWT_SECRET` và mật khẩu trước khi dùng thật.
- Tệp minh chứng lưu ở `server/uploads/`, giới hạn 10 MB mỗi tệp (đổi bằng `MAX_FILE_MB`).

## Thay đổi gần đây

- **28/12/2026:** sửa lỗi tải minh chứng khi chưa bấm Lưu nháp. Trước đây tệp đã lưu nhưng không hiện trong bảng Minh chứng cho đến khi mở lại; nay hiện ngay (`client/src/pages/BaoCao.jsx`).
- **28/12/2026:** thêm dữ liệu mẫu mở rộng và script nạp dữ liệu cho SQL Server.

## Chưa làm

- Xuất báo cáo ra PDF hoặc Word (hiện xuất Excel).
- Gửi thông báo qua email (báo cáo xếp vào hướng phát triển).
