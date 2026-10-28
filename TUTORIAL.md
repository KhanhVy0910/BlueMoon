# TUTORIAL — Hướng dẫn chạy website Blue Moon

Tài liệu này hướng dẫn từng bước để chạy thử website quản lý chung cư **Blue Moon** trên máy cá nhân sau khi tải code từ GitHub.

---

## 1. Chuẩn bị môi trường (chỉ làm một lần)

Cài các phần mềm sau:

| Phần mềm | Phiên bản | Ghi chú |
|---|---|---|
| JDK | 21 trở lên | Khuyến nghị Temurin/Adoptium |
| Node.js | 20.19+ hoặc 22.12+ | Cài kèm npm |
| PowerShell | Có sẵn trên Windows | Dùng để chạy script |
| Docker Desktop | Không bắt buộc | Chỉ cần nếu chạy bằng Docker |

Sau khi cài xong, khởi động lại máy (hoặc ít nhất mở lại terminal).

Kiểm tra nhanh bằng PowerShell:

```powershell
java -version
node -v
npm -v
```

Nếu các lệnh trên hiện phiên bản là đã sẵn sàng.

---

## 2. Tải code từ GitHub

### Cách A — Tải ZIP (dễ nhất)

1. Mở trang GitHub của dự án.
2. Bấm nút **Code** màu xanh.
3. Chọn **Download ZIP**.
4. Giải nén ra một thư mục, ví dụ:

```text
D:\bluemoon
```

5. Mở thư mục vừa giải nén. Phải thấy các thành phần:

```text
backend\
frontend\
run-local.ps1
stop-local.ps1
docker-compose.yml
tài liệu\
```

> Nếu giải nén ra một thư mục con (ví dụ `bluemoon-main`), hãy mở đúng thư mục con đó.

### Cách B — Dùng Git

```powershell
git clone <đường-dẫn-repo-github>
cd <tên-thư-mục-vừa-clone>
```

---

## 3. Chạy nhanh trên Windows (khuyến nghị)

### Bước 1 — Chạy file `run-local.ps1`

**Không bấm đúp trực tiếp vào file** vì Windows có thể mở file bằng Notepad.

Chọn một trong hai cách:

**Cách 1 — Dùng menu chuột phải**

1. Chuột phải vào file `run-local.ps1`.
2. Chọn **Run with PowerShell**.

**Cách 2 — Mở PowerShell tại thư mục dự án**

1. Mở thư mục dự án.
2. Nhấn giữ `Shift` + chuột phải vào vùng trống.
3. Chọn **Open PowerShell window here**.
4. Gõ:

```powershell
.\run-local.ps1
```

Nếu PowerShell báo bị chặn script, dùng lệnh sau:

```powershell
powershell -ExecutionPolicy Bypass -File .\run-local.ps1
```

### Bước 2 — Chờ web khởi động

Script sẽ tự:

- Kiểm tra `JAVA_HOME`.
- Cài dependencies frontend nếu chưa có.
- Chạy backend ở cổng **8080**.
- Chạy frontend ở cổng **5173**.
- Chờ đến khi backend sẵn sàng.

Khi thành công, cửa sổ sẽ hiện:

```text
Backend ready at http://localhost:8080
Frontend: http://localhost:5173
Swagger:  http://localhost:8080/swagger-ui.html
Demo accounts: admin | manager | ketoan | kythuat | baove | resident  -  password 123456
```

Trình duyệt sẽ tự mở. Nếu không, mở Chrome/Edge và nhập:

```text
http://localhost:5173
```

### Bước 3 — Đăng nhập

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin` | `123456` |
| Ban quản lý | `manager` | `123456` |
| Kế toán | `ketoan` | `123456` |
| Kỹ thuật | `kythuat` | `123456` |
| Lễ tân / bảo vệ | `baove` | `123456` |
| Cư dân | `resident` | `123456` |

### Bước 4 — Tắt web

Chạy file **`stop-local.ps1`** giống cách chạy `run-local.ps1`:

- Chuột phải vào `stop-local.ps1` → **Run with PowerShell**, hoặc
- Trong PowerShell:

```powershell
.\stop-local.ps1
```

> **Lưu ý:** Nếu web đang chạy, không chạy lại `run-local.ps1` vì sẽ bị trùng cổng. Hãy chạy `stop-local.ps1` trước.

---

## 4. Chạy thủ công (Windows / macOS / Linux)

Nếu không muốn dùng script, mở **2 terminal**.

### Terminal 1 — Backend

Windows:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

macOS/Linux:

```bash
cd backend
chmod +x mvnw
./mvnw spring-boot:run
```

Backend chạy tại:

```text
http://localhost:8080
```

### Terminal 2 — Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend chạy tại:

```text
http://localhost:5173
```

Mở trình duyệt và truy cập `http://localhost:5173`.

---

## 5. Chạy bằng Docker (không cần cài JDK/Node)

Yêu cầu: đã cài **Docker Desktop** và Docker đang chạy.

Tại thư mục gốc dự án:

```bash
docker compose up --build -d
```

Chờ khoảng 1–2 phút, sau đó mở:

```text
http://localhost:5173
```

Xem log:

```bash
docker compose logs -f
```

Dừng hệ thống:

```bash
docker compose down
```

Xóa toàn bộ dữ liệu PostgreSQL và chạy lại từ đầu:

```bash
docker compose down -v
docker compose up --build -d
```

Trong chế độ Docker:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8080`
- Database: PostgreSQL (container `bluemoon-postgres`)

---

## 6. Địa chỉ và tài khoản demo

| Thành phần | Địa chỉ |
|---|---|
| Website | `http://localhost:5173` |
| API Backend | `http://localhost:8080` |
| Swagger UI | `http://localhost:8080/swagger-ui.html` |
| H2 Console (chỉ khi chạy local) | `http://localhost:8080/h2-console` |

Thông tin H2 Console:

```text
JDBC URL: jdbc:h2:file:./data/bluemoon
User Name: sa
Password: (để trống)
```

Tài khoản demo: xem bảng ở mục **3 — Bước 3**.

---

## 7. Dữ liệu và cách reset

### Chạy local bằng H2

- Database được tạo tự động tại `backend/data/`.
- Dữ liệu mẫu được seed tự động ở lần chạy đầu tiên.
- Ảnh đính kèm được lưu tại `backend/uploads/`.

Reset dữ liệu local:

1. Chạy `stop-local.ps1` để tắt backend/frontend.
2. Xóa thư mục:

```text
backend\data\
backend\uploads\
```

3. Chạy lại `run-local.ps1`.

### Chạy bằng Docker

Reset database PostgreSQL:

```bash
docker compose down -v
docker compose up --build -d
```

---

## 8. Kiểm tra nhanh sau khi chạy

Đăng nhập bằng `admin` và thử các chức năng chính:

1. **Tổng quan** — xem KPI, biểu đồ doanh thu/công nợ.
2. **Quản lý mặt bằng** — Tòa nhà, Tầng, Căn hộ, **Hợp đồng thuê**.
3. **Quản lý cư dân** — thêm/sửa cư dân, chuyển đến/chuyển đi.
4. **Tài chính** — danh mục phí, chỉ số điện nước, hóa đơn, thanh toán, công nợ.
5. **Dịch vụ cư dân** — phản ánh/yêu cầu (có đính kèm ảnh), thông báo, đăng ký khách, đánh giá dịch vụ.
6. **Vận hành** — phương tiện, khách ra vào, tài sản, lịch bảo trì.
7. **Báo cáo** — xuất CSV/in.
8. **Tài khoản & phân quyền** — người dùng, vai trò, nhật ký hoạt động, cài đặt.

Đăng nhập bằng `resident` để kiểm tra cổng cư dân:

- Trang chủ, căn hộ, hóa đơn, thanh toán.
- Gửi phản ánh kèm ảnh, theo dõi trạng thái, đánh giá sau khi hoàn thành.
- Thông báo, khách đến thăm (có mã xác nhận), phương tiện, hồ sơ.

---

## 9. Lỗi thường gặp

### 1. Cổng 8080 hoặc 5173 đang bị chiếm

Chạy:

```powershell
.\stop-local.ps1
```

Sau đó chạy lại web.

### 2. Báo không tìm thấy Java / `JAVA_HOME`

- Kiểm tra:

```powershell
java -version
```

- Nếu chưa có, cài JDK 21+ và đặt biến môi trường `JAVA_HOME`.
- Khởi động lại PowerShell sau khi cài.

### 3. PowerShell không cho chạy script

Dùng:

```powershell
powershell -ExecutionPolicy Bypass -File .\run-local.ps1
```

### 4. `npm install` lỗi hoặc frontend không chạy

- Kiểm tra Node.js:

```powershell
node -v
```

- Node cần **20.19+** hoặc **22.12+**.
- Xóa `frontend\node_modules` rồi chạy lại:

```powershell
cd frontend
npm install
npm run dev
```

### 5. Backend không khởi động

Xem log:

```text
backend\backend.log
backend\backend.err.log
```

### 6. Không đăng nhập được

- Kiểm tra đúng tài khoản/mật khẩu ở mục 3.
- Nếu đã reset database, dữ liệu mẫu sẽ được tạo lại ở lần chạy backend tiếp theo.

### 7. Upload ảnh bị lỗi

- Chỉ hỗ trợ JPG, PNG, WEBP, GIF.
- Mỗi ảnh tối đa **5MB**.

### 8. Docker lỗi

Kiểm tra Docker Desktop đang chạy, sau đó:

```bash
docker compose logs -f
docker compose down
docker compose up --build -d
```

---

## 10. Cấu trúc thư mục

```text
.
├── backend\                  # Spring Boot API
│   ├── src\main\java\        # Mã nguồn Java
│   ├── src\main\resources\   # Cấu hình + migration database
│   ├── mvnw / mvnw.cmd       # Maven wrapper
│   └── Dockerfile
├── frontend\                 # React + Vite + Ant Design
│   ├── src\                  # Mã nguồn giao diện
│   ├── package.json
│   └── Dockerfile
├── tài liệu\                 # Đặc tả UI, đặc tả chi tiết, tech stack
├── docker-compose.yml
├── run-local.ps1             # Chạy nhanh backend + frontend trên Windows
├── stop-local.ps1            # Dừng backend + frontend
└── TUTORIAL.md               # File hướng dẫn này
```

---

## 11. Lưu ý khi triển khai thật

Đây là bản demo phục vụ học tập/đồ án:

- Đổi `JWT_SECRET` trong `backend/src/main/resources/application.yml`.
- Đổi mật khẩu PostgreSQL trong `docker-compose.yml`.
- Không dùng mật khẩu demo `123456` cho môi trường thật.
- Bật HTTPS, cấu hình CORS chính xác và sao lưu database trước khi triển khai.

---

## 12. Dành cho người muốn chỉnh sửa code

### 12.1. Quy trình chung khi sửa một chức năng

1. Xác định chức năng thuộc module nào (tòa nhà, cư dân, hóa đơn, yêu cầu…).
2. Sửa **backend** trước nếu cần thêm/sửa dữ liệu hoặc API.
3. Sửa **frontend** để gọi API và hiển thị.
4. Kiểm tra build:
   - Backend: `.\mvnw.cmd compile`
   - Frontend: `npm run build`
5. Chạy lại và test trên giao diện + Swagger.

> Frontend có hot reload: sửa file và lưu là giao diện tự cập nhật.  
> Backend **không có devtools**: sửa file Java phải dừng và chạy lại backend.

### 12.2. Cấu trúc thư mục `backend`

| File / thư mục | Chức năng |
|---|---|
| `pom.xml` | Khai báo Spring Boot, Java 21, thư viện, plugin build |
| `mvnw`, `mvnw.cmd`, `.mvn/` | Maven wrapper, không cần cài Maven |
| `Dockerfile`, `.dockerignore` | Đóng gói backend bằng Docker |
| `src/main/resources/application.yml` | Cổng 8080, database, JWT, CORS, upload, Swagger |
| `src/main/resources/db/migration/` | Flyway migration: `V1__schema.sql`, `V2__rental_contracts.sql` |
| `BlueMoonApplication.java` | Điểm khởi động Spring Boot |
| `config/SecurityConfig.java` | Phân quyền API, JWT, CORS, cho phép `/uploads/**` |
| `config/OpenApiConfig.java` | Cấu hình Swagger |
| `config/WebConfig.java` | Ánh xạ file upload ra `/uploads/**` |
| `domain/` | Entity JPA — mỗi file tương ứng một bảng dữ liệu |
| `repo/` | Repository Spring Data JPA — truy vấn database |
| `service/` | Nghiệp vụ: tính hóa đơn, thống kê, audit, lưu file |
| `security/` | `AuthUser`, `JwtService`, `JwtAuthFilter` |
| `seed/DataSeeder.java` | Tạo dữ liệu demo ở lần chạy đầu tiên |
| `web/` | REST Controller — nơi định nghĩa API cho frontend gọi |

Các controller quan trọng:

- `web/PropertyController.java`: tòa nhà, tầng, căn hộ.
- `web/ResidentController.java`: cư dân.
- `web/ContractController.java`: hợp đồng thuê.
- `web/FinanceController.java`: phí, kỳ hóa đơn, chỉ số điện nước, công nợ.
- `web/InvoiceController.java`: hóa đơn, thanh toán.
- `web/RequestController.java`: yêu cầu sửa chữa (admin).
- `web/ResidentPortalController.java`: toàn bộ API cổng cư dân.
- `web/CommunicationController.java`: thông báo, đánh giá.
- `web/OperationsController.java`: xe, khách, tài sản, bảo trì.
- `web/AdminController.java`: tài khoản, vai trò, cài đặt, audit.
- `web/DashboardController.java`, `web/ReportController.java`: dashboard và báo cáo.

Các service quan trọng:

- `service/InvoiceService.java`: logic tính phí và phát hành hóa đơn.
- `service/ViewService.java`: chuyển entity sang dữ liệu trả về frontend.
- `service/AuditService.java`: ghi nhật ký thao tác.
- `service/StorageService.java`: lưu ảnh đính kèm.

### 12.3. Cấu trúc thư mục `frontend`

| File / thư mục | Chức năng |
|---|---|
| `package.json` | Thư viện và lệnh `dev`, `build`, `preview` |
| `vite.config.ts` | Cổng 5173, proxy `/api` sang backend 8080 |
| `tsconfig*.json` | Cấu hình TypeScript |
| `index.html` | Trang HTML gốc |
| `Dockerfile`, `nginx.conf` | Đóng gói frontend + proxy API khi chạy Docker |
| `src/main.tsx` | Khởi tạo React, theme, router, AuthProvider |
| `src/App.tsx` | Khai báo toàn bộ route và chặn quyền truy cập |
| `src/theme.ts` | Màu sắc, font, kích thước theo design system |
| `src/index.css` | CSS toàn cục, responsive, style bảng/card |
| `src/types.ts` | Kiểu dữ liệu TypeScript khớp API backend |
| `src/lib/api.ts` | Axios gọi API, gắn token, xử lý 401 |
| `src/lib/hooks.ts` | Hook `useFetch` để tải dữ liệu |
| `src/lib/access.ts` | Menu sidebar + quyền từng route + tiêu đề trang |
| `src/lib/format.ts` | Format tiền, ngày, trạng thái, xuất CSV |
| `src/context/AuthContext.tsx` | Đăng nhập, đăng xuất, lưu token |
| `src/context/UiContext.tsx` | Bộ lọc tòa nhà/kỳ dùng chung |
| `src/layouts/AdminLayout.tsx` | Khung giao diện admin: sidebar, header, thông báo |
| `src/layouts/ResidentLayout.tsx` | Khung giao diện cư dân |
| `src/components/` | Component dùng lại: bảng, drawer form, KPI, biểu đồ, badge |
| `src/pages/admin/` | Các trang quản trị |
| `src/pages/resident/` | Các trang cổng cư dân |

Các trang admin:

- **Mặt bằng**: `BuildingsPage`, `FloorsPage`, `ApartmentsPage`, `ApartmentDetailPage`, `ContractsPage`.
- **Cư dân**: `ResidentsPage`, `ResidentDetailPage`.
- **Tài chính**: `FinanceOverviewPage`, `FeeTypesPage`, `MeterReadingsPage`, `InvoicesPage`, `InvoiceDetailPage`, `PaymentsPage`, `DebtsPage`.
- **Dịch vụ**: `RequestsPage`, `RequestDetailPage`, `AnnouncementsPage`, `FeedbackPage`.
- **Vận hành**: `VehiclesPage`, `VisitorsPage`, `FacilitiesPage`, `MaintenancePage`.
- **Hệ thống**: `ReportsPage`, `UsersPage`, `RolesPage`, `AuditLogsPage`, `SettingsPage`.

Các trang cư dân:

- `ResidentHomePage`, `ResidentApartmentsPage`.
- `ResidentInvoicesPage`, `ResidentInvoiceDetailPage`, `ResidentPaymentsPage`.
- `ResidentRequestsPage`, `ResidentRequestDetailPage`, `ResidentFeedbackPage`.
- `ResidentAnnouncementsPage`, `ResidentVisitorsPage`, `ResidentVehiclesPage`, `ResidentProfilePage`.

### 12.4. Muốn thêm/sửa một chức năng thì sửa file nào?

**Ví dụ: thêm trang “Báo cáo sự cố nâng cao”**

Backend:

1. Thêm API trong `web/ReportController.java` hoặc tạo controller mới.
2. Thêm logic trong `service/` nếu cần tính toán.
3. Nếu cần bảng/cột mới: thêm entity trong `domain/`, repo trong `repo/`, migration `V3__...sql`.
4. Phân quyền bằng `@PreAuthorize` trong controller.

Frontend:

1. Tạo trang mới trong `src/pages/admin/`.
2. Import và khai báo route trong `src/App.tsx`.
3. Thêm menu + quyền + tiêu đề trong `src/lib/access.ts`.
4. Thêm kiểu dữ liệu vào `src/types.ts`.
5. Gọi API bằng `api.get(...)` hoặc hook `useFetch(...)`.
6. Chạy `npm run build` để kiểm tra TypeScript.

**Ví dụ: đổi màu/logo/font**

- Màu sắc, font, bo góc: `src/theme.ts`.
- CSS chi tiết: `src/index.css`.
- Logo/tên: `src/layouts/AdminLayout.tsx`, `src/layouts/ResidentLayout.tsx`.

**Ví dụ: đổi cổng chạy**

- Backend: sửa `server.port` trong `application.yml` hoặc biến môi trường `SERVER_PORT`.
- Frontend: sửa `server.port` trong `vite.config.ts`.
- Nếu đổi cổng frontend, cập nhật `CORS_ORIGINS` trong `application.yml`/`docker-compose.yml`.

**Ví dụ: đổi dữ liệu demo**

- Sửa `backend/src/main/java/com/bluemoon/seed/DataSeeder.java`.
- Dữ liệu chỉ seed khi database trống.
- Muốn seed lại: dừng backend, xóa `backend/data/`, chạy lại.

### 12.5. Thêm bảng hoặc cột database

1. Tạo file migration mới, ví dụ:

```text
backend/src/main/resources/db/migration/V3__ten_thay_doi.sql
```

2. Viết SQL `CREATE TABLE` hoặc `ALTER TABLE`.
3. Cập nhật entity trong `domain/`.
4. Cập nhật repository trong `repo/` nếu cần truy vấn mới.
5. Cập nhật controller/service để trả dữ liệu.
6. Cập nhật `types.ts` và trang frontend tương ứng.

> Không sửa trực tiếp `V1__schema.sql` hoặc `V2__rental_contracts.sql` sau khi đã chạy, vì Flyway sẽ báo lỗi checksum.

### 12.6. File không nên sửa

- `backend/target/` — file build tự sinh.
- `backend/data/` — database H2 local.
- `backend/uploads/` — ảnh người dùng tải lên.
- `frontend/node_modules/` — thư viện cài tự động.
- `frontend/dist/` — bản build tự sinh.
- Các file `.log`, `tsconfig.tsbuildinfo`.

### 12.7. Lệnh kiểm tra sau khi sửa

Backend:

```powershell
cd backend
.\mvnw.cmd compile
```

Frontend:

```powershell
cd frontend
npm run build
```

Chạy lại toàn bộ:

```powershell
.\stop-local.ps1
.\run-local.ps1
```

### 12.8. Debug khi sửa code

- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Log backend: `backend\backend.log`, `backend\backend.err.log`
- Log frontend: `frontend\vite.log`
- H2 Console: `http://localhost:8080/h2-console`
- Mở DevTools trình duyệt (F12) → tab **Network** để xem request/response API.
- Nếu API trả `401`: token hết hạn hoặc chưa đăng nhập.
- Nếu API trả `403`: tài khoản không có quyền — kiểm tra `@PreAuthorize` ở backend và `access.ts` ở frontend.
