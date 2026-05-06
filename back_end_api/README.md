# BÁO CÁO KỸ THUẬT BACKEND — PROJECT `demo`

> **Ngôn ngữ / Framework:** Java 17 · Spring Boot · Spring Security · Spring Data JPA · Lombok

---

## 1. TỔNG QUAN MODULE

Project `demo` là một **REST API backend** được xây dựng bằng Spring Boot, phục vụ cho một hệ thống quản trị thông tin pháp lý (Legal Document Management System) với chức năng hỗ trợ người dùng (Help Desk). Hệ thống bao gồm **6 domain chính**:

| # | Domain | Base Path | Chức năng |
|---|--------|-----------|-----------|
| 1 | **Xác thực & Người dùng** | `/api/auth` | Đăng ký, đăng nhập, JWT, quản lý tài khoản |
| 2 | **Văn bản pháp lý** | `/api/legal-documents` | CRUD văn bản + tìm kiếm nâng cao + đếm lượt xem |
| 3 | **Danh mục pháp lý** | `/api/legal-categories` | CRUD danh mục phân loại văn bản |
| 4 | **FAQ** | `/api/faq` | CRUD câu hỏi thường gặp |
| 5 | **Yêu cầu hỗ trợ** | `/api/support-request` | CRUD ticket + gửi email phản hồi |
| 6 | **Dashboard Admin** | `/api/admin/dashboard` | Thống kê tổng quan hệ thống |

**Các thành phần kỹ thuật nổi bật:**
- **Bảo mật:** JWT token được lưu trong HTTP-only Cookie (SameSite=Lax), Spring Security
- **Email:** Tích hợp MailService gửi email xác nhận đăng ký, khôi phục mật khẩu, phản hồi ticket
- **PDF:** Tích hợp PDFService — tự động sinh file PDF và gửi sang service ngoài sau khi tạo văn bản
- **Phân trang:** Spring Data `Page<T>` cho tìm kiếm văn bản pháp lý
- **Logging:** Sử dụng `@Slf4j` (Lombok) ở toàn bộ Controller và Service

---

## 2. DANH SÁCH API ENDPOINTS

### 2.1 — Auth / User (`/api/auth`)

| HTTP Method | Endpoint | Mô tả | Request Body / Params | Response (Success) |
|-------------|----------|-------|-----------------------|--------------------|
| `POST` | `/api/auth/register` | Đăng ký tài khoản mới | Body: `RegisterDTO` (`username`, `email`, `password`, ...) | `200 OK` · `{ message: "Đăng ký thành công! Vui lòng kiểm tra email." }` |
| `POST` | `/api/auth/login` | Đăng nhập, nhận JWT cookie | Body: `LoginDTO` (`username`, `password`) | `200 OK` · Cookie `token` (HttpOnly) · Body: `{ role: "USER"\|"ADMIN" }` |
| `POST` | `/api/auth/forgot-password` | Gửi mật khẩu tạm thời qua email | Body: `{ email: string }` | `200 OK` · `{ message: "Đã gửi mật khẩu mới vào email!" }` |
| `PUT` | `/api/auth/update-password` | Đổi mật khẩu (đã đăng nhập) | Body: `UpdatePassword` (`username`, `password`, `newPassword`) | `200 OK` · `{ message: "Cập nhật mật khẩu thành công!" }` |
| `GET` | `/api/auth/accept_account` | Kích hoạt tài khoản qua link email | Param: `token` (String) | `200 OK` · `{ message: "Kích hoạt tài khoản thành công!" }` |
| `GET` | `/api/auth/re-send-token` | Gửi lại email xác thực | Param: `email` (String) | `200 OK` · `{ message: "Token đã được gửi lại..." }` |
| `GET` | `/api/auth/profile` | Lấy thông tin profile của user hiện tại | Header: `Cookie: token=...` (JWT) | `200 OK` · `UsersEntity` (JSON) |
| `GET` | `/api/auth/users` | Lấy danh sách tất cả người dùng | Header: JWT Cookie | `200 OK` · `List<UserDTO>` |
| `PUT` | `/api/auth/users/{id}/role` | Cập nhật vai trò người dùng | Path: `id` (Integer) · Body: `{ role: string }` | `200 OK` · `{ message: "Cập nhật quyền thành công!" }` |
| `DELETE` | `/api/auth/users/{id}` | Xóa người dùng | Path: `id` (Integer) | `200 OK` · `{ message: "Đã xóa người dùng thành công!" }` |
| `GET` | `/api/auth/stats/recent-users` | Lấy 4 người dùng đăng ký gần nhất | _(không có)_ | `200 OK` · `List<UserDTO>` (max 4 items) |
| `GET` | `/api/auth/stats/monthly-users` | Thống kê người dùng theo tháng | Param: `month` (int, mặc định: tháng hiện tại) · `year` (int, mặc định: năm hiện tại) | `200 OK` · `{ month, year, count, users: List<UserDTO> }` |

---

### 2.2 — Văn bản pháp lý (`/api/legal-documents`)

| HTTP Method | Endpoint | Mô tả | Request Body / Params | Response (Success) |
|-------------|----------|-------|-----------------------|--------------------|
| `POST` | `/api/legal-documents` | Tạo văn bản pháp lý mới | Body: `LegalDocumentDTO` (title, content, type, issuingAgency, issueDate, link, status, categoryId, ...) | `201 Created` · `LegalDocumentDTO` |
| `PUT` | `/api/legal-documents/{id}` | Cập nhật văn bản | Path: `id` (Integer) · Body: `LegalDocumentDTO` | `200 OK` · `LegalDocumentDTO` |
| `DELETE` | `/api/legal-documents/{id}` | Xóa văn bản | Path: `id` (Integer) | `200 OK` (body rỗng) |
| `GET` | `/api/legal-documents/{id}` | Lấy chi tiết văn bản (tăng lượt xem) | Path: `id` (Integer) | `200 OK` · `LegalDocumentDTO` |
| `GET` | `/api/legal-documents` | Lấy tất cả văn bản | _(không có)_ | `200 OK` · `List<LegalDocumentDTO>` |
| `GET` | `/api/legal-documents/getMaxcount` | Lấy văn bản có lượt xem cao nhất | _(không có)_ | `200 OK` · `List<LegalDocumentDTO>` |
| `GET` | `/api/legal-documents/search` | Tìm kiếm văn bản có phân trang | Param: `keyword` · `type` · `agency` · `year` (Integer) · `page` (mặc định 0) · `size` (mặc định 10) | `200 OK` · `Page<LegalDocumentDTO>` |

---

### 2.3 — Danh mục pháp lý (`/api/legal-categories`)

| HTTP Method | Endpoint | Mô tả | Request Body / Params | Response (Success) |
|-------------|----------|-------|-----------------------|--------------------|
| `POST` | `/api/legal-categories` | Tạo danh mục mới | Body: `LegalCategoriesDTO` (`name`, ...) | `200 OK` · `LegalCategoriesDTO` |
| `PUT` | `/api/legal-categories/{id}` | Cập nhật danh mục | Path: `id` (Integer) · Body: `LegalCategoriesDTO` | `200 OK` · `LegalCategoriesDTO` |
| `DELETE` | `/api/legal-categories/{id}` | Xóa danh mục | Path: `id` (Integer) | `200 OK` (body rỗng) |
| `GET` | `/api/legal-categories/{id}` | Lấy chi tiết danh mục | Path: `id` (Integer) | `200 OK` · `LegalCategoriesDTO` |
| `GET` | `/api/legal-categories` | Lấy tất cả danh mục | _(không có)_ | `200 OK` · `List<LegalCategoriesDTO>` |

---

### 2.4 — FAQ (`/api/faq`)

| HTTP Method | Endpoint | Mô tả | Request Body / Params | Response (Success) |
|-------------|----------|-------|-----------------------|--------------------|
| `POST` | `/api/faq` | Tạo câu hỏi FAQ mới | Body: `FAQDTO` (`question`, `answer`) | `200 OK` · `FAQDTO` |
| `PUT` | `/api/faq/{id}` | Cập nhật FAQ | Path: `id` (Integer) · Body: `FAQDTO` | `200 OK` · `FAQDTO` |
| `DELETE` | `/api/faq/{id}` | Xóa FAQ | Path: `id` (Integer) | `200 OK` (body rỗng) |
| `GET` | `/api/faq/{id}` | Lấy chi tiết FAQ | Path: `id` (Integer) | `200 OK` · `FAQDTO` |
| `GET` | `/api/faq` | Lấy tất cả FAQ | _(không có)_ | `200 OK` · `List<FAQDTO>` |

---

### 2.5 — Yêu cầu hỗ trợ (`/api/support-request`)

| HTTP Method | Endpoint | Mô tả | Request Body / Params | Response (Success) |
|-------------|----------|-------|-----------------------|--------------------|
| `POST` | `/api/support-request` | Tạo ticket hỗ trợ mới | Body: `SupportRequestDTO` (`subject`, `message`, `userId`, ...) | `200 OK` · `SupportRequestDTO` |
| `PUT` | `/api/support-request/{id}` | Cập nhật ticket | Path: `id` (Integer) · Body: `SupportRequestDTO` | `200 OK` · `SupportRequestDTO` |
| `DELETE` | `/api/support-request/{id}` | Xóa ticket | Path: `id` (Integer) | `200 OK` (body rỗng) |
| `GET` | `/api/support-request/{id}` | Lấy chi tiết ticket | Path: `id` (Integer) | `200 OK` · `SupportRequestDTO` |
| `GET` | `/api/support-request` | Lấy tất cả ticket | _(không có)_ | `200 OK` · `List<SupportRequestDTO>` |
| `POST` | `/api/support-request/{id}/reply` | Admin phản hồi ticket qua email | Path: `id` (Integer) · Body: `SupportRequestReplyDTO` (`replyMessage`) | `200 OK` · `{ message: "Sent reply email successfully!" }` |

---

### 2.6 — Dashboard Admin (`/api/admin/dashboard`)

| HTTP Method | Endpoint | Mô tả | Request Body / Params | Response (Success) |
|-------------|----------|-------|-----------------------|--------------------|
| `GET` | `/api/admin/dashboard/stats` | Lấy thống kê tổng quan hệ thống | _(không có)_ | `200 OK` · JSON Map với 10 trường thống kê (xem chi tiết bên dưới) |

**Cấu trúc Response `/api/admin/dashboard/stats`:**
```json
{
  "totalUsers": 150,
  "newUsersThisMonth": 12,
  "newUsersThisWeek": 3,
  "totalAdmins": 2,
  "totalDocuments": 45,
  "activeDocuments": 40,
  "totalFaqs": 20,
  "totalSupportRequests": 30,
  "pendingSupportRequests": 5,
  "resolvedSupportRequests": 22
}
```

---

## 3. CHI TIẾT LUỒNG XỬ LÝ (BUSINESS LOGIC FLOW)

### 3.1 — `UserService` (Xác thực & Quản lý người dùng)

#### 🔐 `register(RegisterDTO)` — Đăng ký tài khoản

```
[Client] POST /api/auth/register
    │
    ├─► [Controller] Validate @Valid trên RegisterDTO
    │       └─ Nếu lỗi validation → 400 Bad Request + Map<field, errorMsg>
    │
    ├─► [Service] Kiểm tra username đã tồn tại?
    │       └─ Có → ném ResponseStatusException(409 CONFLICT, "Username is already in use")
    │
    ├─► [Service] Kiểm tra email đã tồn tại?
    │       └─ Có → ném ResponseStatusException(409 CONFLICT, "Email is already in use")
    │
    ├─► [Service] Convert DTO → Entity, mã hóa password bằng BCrypt
    ├─► [Service] Sinh UUID token xác thực, TTL = 24 giờ
    ├─► [MailService] Gửi email chứa link kích hoạt "http://localhost:3000/accept_account?token=..."
    │       └─ Nếu lỗi → ném ResponseStatusException(500 INTERNAL_SERVER_ERROR)
    ├─► [DB] Lưu UsersEntity (status = 0 — chưa kích hoạt)
    ├─► [DB] Lưu TokenRegisterEntity (token, expirationDate, userId)
    └─► [Controller] 200 OK + { message: "Đăng ký thành công!..." }
```

> [!NOTE]
> Tài khoản mới có `status = 0` (inactive). Người dùng **phải** kích hoạt qua email trước khi đăng nhập.

---

#### 🔑 `login(LoginDTO)` — Đăng nhập

```
[Client] POST /api/auth/login
    │
    ├─► [Controller] Validate @Valid LoginDTO
    │
    ├─► [Service] Tìm user theo username VÀ status = 1 (active)
    │       └─ Không tìm thấy → 401 UNAUTHORIZED "Username or password is incorrect"
    │
    ├─► [Service] So sánh password (BCrypt matches)
    │       └─ Không khớp → 401 UNAUTHORIZED "Username or password is incorrect"
    │
    ├─► [Service] Tạo JWT token từ UsersEntity
    ├─► [Controller] Tính thời gian còn lại của token → set maxAge cookie
    ├─► [Controller] Tạo ResponseCookie (httpOnly=true, sameSite=Lax, secure=false)
    └─► [Controller] 200 OK + Set-Cookie header + Body: { role: "USER"|"ADMIN" }
```

> [!WARNING]
> `secure=false` — Cookie không yêu cầu HTTPS. Cần đổi thành `secure=true` khi triển khai production với HTTPS.

---

#### 📧 `forgotPassword(email)` — Quên mật khẩu

```
[Client] POST /api/auth/forgot-password { email }
    │
    ├─► [Controller] Kiểm tra email null/blank → 400 Bad Request
    │
    ├─► [Service] Tìm user theo email
    │       └─ Không tồn tại → 404 NOT_FOUND
    │
    ├─► [Service] Sinh mật khẩu ngẫu nhiên 6 chữ số (format: "%06d")
    ├─► [Service] Mã hóa mật khẩu mới → lưu DB
    ├─► [MailService] Gửi email chứa mật khẩu tạm thời
    │       └─ Lỗi MessagingException → 500 INTERNAL_SERVER_ERROR
    └─► [Controller] 200 OK + { message: "Đã gửi mật khẩu mới vào email!" }
```

---

#### ✅ `acceptAccount(token)` — Kích hoạt tài khoản

```
[Client] GET /api/auth/accept_account?token=...
    │
    ├─► [Service] Tìm TokenRegisterEntity theo token
    │       └─ Không tồn tại → 401 UNAUTHORIZED "Token not found"
    │
    ├─► [Service] Kiểm tra token đã hết hạn?
    │       └─ expirationDate < now → 401 UNAUTHORIZED "Token is expired"
    │
    ├─► [Service] Lấy UsersEntity từ token, set status = 1 (active)
    ├─► [DB] Lưu user với status cập nhật
    └─► [Controller] 200 OK + { message: "Kích hoạt tài khoản thành công!" }
```

---

#### 🔄 `resendToken(email)` — Gửi lại email xác thực

```
[Client] GET /api/auth/re-send-token?email=...
    │
    ├─► [Service] Tìm user theo email → không tìm thấy → 404 NOT_FOUND
    │
    ├─► [Service] Kiểm tra token còn hiệu lực trong DB?
    │       └─ Vẫn còn valid → 401 UNAUTHORIZED "The token has been sent..."
    │           (tránh spam gửi lại)
    │
    ├─► [Service] Sinh UUID token mới, TTL = 24 giờ
    ├─► [MailService] Gửi email link kích hoạt mới
    ├─► [DB] Lưu TokenRegisterEntity mới
    └─► [Controller] 200 OK + { message: "Token đã được gửi lại..." }
```

---

#### 📊 `getRecentRegisteredUsers()` & `getMonthlyRegisteredUsers(month, year)`

- **Recent Users:** Lấy toàn bộ user từ DB → sort giảm dần theo `id` → lấy `limit(4)` → map sang `UserDTO`
- **Monthly Users:** Tính `start` = ngày 1 của tháng/năm (00:00:00) và `end` = ngày cuối tháng (23:59:59) → query DB theo khoảng `createdAt` → map sang `UserDTO`

---

### 3.2 — `LegalDocumentService` (Văn bản pháp lý)

#### ➕ `create(LegalDocumentDTO)` — Tạo văn bản

```
[Client] POST /api/legal-documents { LegalDocumentDTO }
    │
    ├─► [Controller] Validate @Valid DTO
    ├─► [Service] Convert DTO → Entity
    ├─► [Service] Set createdAt = updatedAt = LocalDateTime.now()
    ├─► [Service] Nếu status null → mặc định = true (active)
    ├─► [DB] Lưu LegalDocumentEntity
    ├─► [PDFService] Sinh file PDF từ document đã lưu
    ├─► [PDFService] Gửi file PDF lên service ngoài (tên file: "LegalDoc_{id}.pdf")
    │       └─ Nếu lỗi → log error + ném lại exception → 500
    └─► [Controller] 201 CREATED + LegalDocumentDTO
```

> [!IMPORTANT]
> Luồng tạo văn bản kết hợp 2 side-effect: **lưu DB** + **sinh PDF + gửi ra ngoài**. Nếu PDFService lỗi, transaction DB **không bị rollback** (không có `@Transactional`), gây ra dữ liệu không nhất quán.

---

#### ✏️ `update(LegalDocumentDTO)` — Cập nhật văn bản

```
[Client] PUT /api/legal-documents/{id}
    │
    ├─► [Service] Tìm entity theo id
    │       └─ Không tồn tại → RuntimeException "Legal Document not found" → 500
    │
    ├─► [Service] Cập nhật các trường: title, content, type, updatedAt, issuingAgency, issueDate
    ├─► [Service] Nếu dto.link != null → cập nhật link
    ├─► [Service] Nếu dto.status != null → cập nhật status
    ├─► [Service] Nếu dto.categoryId != null → set category bằng proxy entity (chỉ set id)
    ├─► [DB] Lưu entity đã cập nhật
    └─► [Controller] 200 OK + LegalDocumentDTO
```

---

#### 👁️ `findById(id)` — Xem chi tiết văn bản (tăng lượt xem)

```
[Client] GET /api/legal-documents/{id}
    │
    ├─► [@Transactional] Bắt đầu transaction
    ├─► [DB] repository.incrementViewCount(id) — câu lệnh UPDATE tăng viewCount
    ├─► [DB] Tìm entity theo id
    │       └─ Không tồn tại → RuntimeException "Legal Document not found"
    ├─► [Service] Convert Entity → DTO
    └─► [Controller] 200 OK + LegalDocumentDTO
```

---

#### 🔍 `searchDocuments(keyword, type, agency, year, page, size)` — Tìm kiếm nâng cao

```
[Client] GET /api/legal-documents/search?keyword=...&type=...&page=0&size=10
    │
    ├─► [Service] Xử lý null/blank: nếu param trống → truyền null vào repository
    ├─► [Service] Tạo PageRequest với Sort.by(DESC, "issueDate")
    ├─► [DB] repository.searchDocuments(kw, tp, ag, year, pageable)
    │         (JPQL/native query với các điều kiện null-safe)
    └─► [Controller] 200 OK + Page<LegalDocumentDTO> (bao gồm totalElements, totalPages, ...)
```

---

#### 🏆 `findMaxCount(dtos)` — Tìm văn bản xem nhiều nhất

```
[Service]
    ├─► Lấy lại toàn bộ văn bản từ DB (bỏ qua tham số dtos truyền vào)
    ├─► Nếu list rỗng → trả về Collections.emptyList()
    ├─► Tìm maxViewCount = max(dto.count) (null được coi là 0)
    └─► Lọc các văn bản có count == maxViewCount → trả về list
```

> [!NOTE]
> Hàm này có **design issue**: tham số `dtos` bị bỏ qua và query lại DB, gây dư thừa một lần gọi DB trong Controller (`findAll()` rồi lại `findMaxCount()` cũng gọi `findAll()`).

---

### 3.3 — `FAQService` (Câu hỏi thường gặp)

Luồng CRUD đơn giản, pattern giống nhau:

| Hành động | Logic chính | Exception |
|-----------|-------------|-----------|
| `create` | Convert DTO → Entity, set `createAt = new Date()`, save, convert ngược về DTO | Không ném exception cụ thể |
| `update` | `findById` (ném `RuntimeException "FAQ not found"` nếu thiếu), cập nhật `question`/`answer`, save | `RuntimeException` nếu không tìm thấy |
| `deleteFAQ` | `deleteById` trong try/catch | `RuntimeException("Error deleting FAQ")` bao ngoài exception gốc |
| `findById` | `findById` + `.orElseThrow(RuntimeException)` | `RuntimeException "FAQ not found"` |
| `findAll` | `findAll()` + stream map + collect | Không |

---

### 3.4 — `LegalCategoriesService` (Danh mục pháp lý)

Pattern tương tự FAQ với 2 timestamp `createdAt` và `updatedAt`:

| Hành động | Logic chính | Exception |
|-----------|-------------|-----------|
| `create` | Convert DTO → Entity, set `createdAt = updatedAt = now()`, save | Không ném exception cụ thể |
| `update` | Tìm entity → cập nhật `name` + `updatedAt`, save | `RuntimeException "Legal Category not found"` |
| `delete` | `deleteById` trong try/catch | `RuntimeException("Error deleting Legal Category")` |
| `findById` | `.orElseThrow(RuntimeException)` | `RuntimeException "Legal Category not found"` |
| `findAll` | `findAll()` → stream map | Không |

---

### 3.5 — `SupportRequestService` (Yêu cầu hỗ trợ — Help Desk)

#### ➕ `create(SupportRequestDTO)` — Tạo ticket

```
[Service]
    ├─► Convert DTO → Entity
    ├─► Set createdAt = LocalDateTime.now()
    ├─► Nếu status null → mặc định = 0 (PENDING)
    ├─► [DB] save
    └─► Convert Entity → DTO, trả về
```

**Bảng trạng thái ticket (status):**

| Giá trị | Ý nghĩa |
|---------|---------|
| `0` hoặc `null` | PENDING — Chờ xử lý |
| `1` | IN_PROGRESS — Đang xử lý |
| `2` | RESOLVED — Đã giải quyết (Admin đã reply) |

---

#### 📨 `replyToSupportRequest(id, replyDTO)` — Admin phản hồi ticket

```
[Client] POST /api/support-request/{id}/reply { replyMessage }
    │
    ├─► [Service] Tìm SupportRequest theo id
    │       └─ Không tồn tại → RuntimeException "Support Request not found"
    │
    ├─► [Service] Kiểm tra user và email của user có tồn tại?
    │       └─ Không có → RuntimeException "Email of the user not found"
    │
    ├─► [Service] Build nội dung email HTML với:
    │       - Tên user (fullname hoặc "User" nếu null)
    │       - Nội dung yêu cầu gốc (request.message)
    │       - Nội dung phản hồi Admin (replyDTO.replyMessage)
    │
    ├─► [MailService] sendReplyEmail(userEmail, subject, emailContent)
    │       └─ Lỗi → log error + RuntimeException "Error sending mail"
    │
    ├─► [Service] Set status = 2 (RESOLVED)
    ├─► [DB] save request đã cập nhật
    └─► [Controller] 200 OK + { message: "Sent reply email successfully!" }
```

---

### 3.6 — `DashboardController` — Thống kê tổng quan

> **Lưu ý:** Module này xử lý trực tiếp trong Controller (không qua Service layer), đây là anti-pattern cần refactor.

```
[Client] GET /api/admin/dashboard/stats
    │
    ├─► [DB] Lấy toàn bộ user (findAll)
    │
    ├─► [Self-healing logic] Duyệt từng user:
    │       └─ Nếu user.createdAt == null → gán Date.now(), save
    │           (Dữ liệu legacy thiếu ngày tạo được tự động vá)
    │
    ├─► Tính totalUsers = allUsers.size()
    ├─► Tính newUsersThisMonth: query Users có createdAt trong [đầu tháng – cuối tháng]
    ├─► Tính newUsersThisWeek: query Users có createdAt trong [7 ngày trước – now]
    ├─► Tính totalAdmins: users WHERE rolename = "ADMIN"
    │
    ├─► [DB] legalDocumentRepository.count() → totalDocuments
    ├─► [DB] findAll + filter(status == true) → activeDocuments
    │
    ├─► [DB] faqRepository.count() → totalFaqs
    │
    ├─► [DB] supportRequestRepository.count() → totalSupportRequests
    ├─► [DB] findAll + filter(status == null || == 0) → pendingSupportRequests
    ├─► [DB] findAll + filter(status == 2) → resolvedSupportRequests
    │
    ├─► Gom 10 trường vào HashMap
    │
    └─► [Controller] 200 OK + Map<String, Object>
         Catch Exception → log.error + rethrow (→ 500)
```

> [!WARNING]
> Dashboard thực hiện **nhiều lần `findAll()`** trên các bảng lớn (LegalDocument, SupportRequest) chỉ để filter ở tầng ứng dụng. Với dữ liệu lớn, đây là **N+1 / Full-table-scan bottleneck** nghiêm trọng. Cần thay bằng các câu `COUNT(*) WHERE status = ...` ở tầng DB.

---

## TÓM TẮT CÁC ĐIỂM RỦI RO KỸ THUẬT

| # | Vấn đề | Vị trí | Mức độ | Giải pháp đề xuất |
|---|--------|--------|--------|--------------------|
| 1 | `secure=false` trên cookie JWT | `UserController.login()` | 🔴 Cao | Bật `secure=true` khi deploy HTTPS |
| 2 | Thiếu `@Transactional` khi tạo văn bản có PDF | `LegalDocumentServiceImpl.create()` | 🟠 Trung bình | Thêm `@Transactional`, xử lý rollback nếu PDF lỗi |
| 3 | Business logic trong Controller | `DashboardController` | 🟠 Trung bình | Chuyển toàn bộ logic qua `DashboardService` |
| 4 | Full-table-scan trong Dashboard | `DashboardController.getDashboardStats()` | 🔴 Cao | Dùng `COUNT` query thay vì `findAll()` + filter |
| 5 | `findMaxCount()` double-query | `LegalDocumentServiceImpl` | 🟡 Thấp | Bỏ tham số `dtos`, gọi 1 lần duy nhất |
| 6 | Hardcode URL localhost trong register | `UserServiceImpl.register()` | 🟠 Trung bình | Đưa URL vào `application.properties` |
| 7 | Exception dùng RuntimeException chung | Toàn bộ Service | 🟡 Thấp | Tạo custom exception (`ResourceNotFoundException`) để phân biệt HTTP status 404 vs 500 |
