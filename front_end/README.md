# TÀI LIỆU KỸ THUẬT FRONTEND — `btlweb-admin`

> **Vai trò tài liệu:** Senior Frontend Architect Technical Report
> **Framework:** Next.js 14+ (App Router) | **Ngôn ngữ:** JavaScript (React)
> **Base URL API:** `http://localhost:8080` (env: `NEXT_PUBLIC_API_URL`)
> **Ngày lập:** 2026-04-16

---

## 1. TỔNG QUAN GIAO DIỆN

`btlweb-admin` là **trang quản trị nội bộ (Admin Portal)** cho hệ thống *AI Tra Cứu Luật*. Ứng dụng cung cấp một giao diện single-page hoàn chỉnh với layout 2 cột (sidebar + main content) dành riêng cho nhân viên quản trị (role = `ADMIN`).

### Các màn hình chính

| Đường dẫn | Màn hình | Mục đích |
|---|---|---|
| `/login` | Đăng nhập | Xác thực Admin vào hệ thống |
| `/register` | Đăng ký | Tạo tài khoản Admin mới |
| `/accept_account?token=` | Kích hoạt tài khoản | Xác thực email token kích hoạt tài khoản |
| `/` | Dashboard | Tổng quan: thống kê, người dùng mới, ticket đang chờ |
| `/users` | Quản lý Người dùng | Xem, lọc, phân quyền, xoá tài khoản |
| `/faqs` | Quản lý FAQ | CRUD câu hỏi – trả lời thường gặp |
| `/support-requests` | Yêu cầu hỗ trợ | Xử lý ticket, phản hồi qua email, cập nhật trạng thái |
| `/categories` | Danh mục pháp lý | CRUD danh mục phân loại văn bản |
| `/documents` | Văn bản pháp luật | CRUD văn bản, tìm kiếm có phân trang |

### Quyền truy cập

Mọi route trừ `/login`, `/register`, `/accept_account` đều yêu cầu:
- Cookie phiên hợp lệ (JWT / Session)
- `rolename === "ADMIN"` — kiểm tra bởi `LayoutWrapper`

---

## 2. CẤU TRÚC COMPONENT (COMPONENT TREE)

### 2.1 Sơ đồ phân cấp

```mermaid
graph TD
    RootLayout["RootLayout (layout.js) — Server Component"]
    LW["LayoutWrapper — SMART: Auth Guard"]
    Sidebar["Sidebar — DUMB: Navigation"]
    Topbar["Topbar — Semi-Smart: Profile Dropdown"]
    PageContent["page-content (slot: children)"]

    RootLayout --> LW
    LW --> Sidebar
    LW --> Topbar
    LW --> PageContent

    PageContent --> Dashboard["Dashboard — SMART"]
    PageContent --> LoginPage["LoginPage — SMART"]
    PageContent --> RegisterPage["RegisterPage — SMART"]
    PageContent --> AcceptAccount["AcceptAccountPage — Suspense Wrapper"]
    AcceptAccount --> AcceptContent["AcceptAccountContent — SMART"]
    PageContent --> UsersPage["UsersPage — SMART"]
    PageContent --> FAQPage["FAQPage — SMART"]
    PageContent --> SupportRequestsPage["SupportRequestsPage — SMART"]
    PageContent --> CategoriesPage["CategoriesPage — SMART"]
    PageContent --> DocumentsPage["DocumentsPage — SMART"]
```

### 2.2 Phân loại Smart / Dumb

| Component | File | Loại | Lý do |
|---|---|---|---|
| `RootLayout` | `app/layout.js` | **Server** | Không có `"use client"`, chỉ wrap metadata + font |
| `LayoutWrapper` | `components/LayoutWrapper.js` | **Smart** | Gọi API `/api/auth/profile`, điều khiển auth routing |
| `Sidebar` | `components/Sidebar.js` | **Dumb** | Không có state/API — chỉ render nav list dựa vào `usePathname()` |
| `Topbar` | `components/Topbar.js` | **Semi-Smart** | Có state nội bộ (dropdown), data nhận qua props từ `LayoutWrapper` |
| `Dashboard` | `app/page.js` | **Smart** | Gọi 3 API song song bằng `Promise.all` |
| `LoginPage` | `app/login/page.js` | **Smart** | Gọi API đăng nhập, quản lý form state |
| `RegisterPage` | `app/register/page.js` | **Smart** | Gọi API đăng ký, redirect sau 2 giây |
| `AcceptAccountPage` | `app/accept_account/page.js` | **Dumb Wrapper** | Chỉ cung cấp `<Suspense>` boundary |
| `AcceptAccountContent` | *(trong accept_account/page.js)* | **Smart** | Đọc URL params, gọi API verify token |
| `UsersPage` | `app/users/page.js` | **Smart** | CRUD users, search/filter local, modal edit |
| `FAQPage` | `app/faqs/page.js` | **Smart** | CRUD FAQ, modal thêm/sửa |
| `SupportRequestsPage` | `app/support-requests/page.js` | **Smart** | Gọi API ticket, modal reply, cập nhật status |
| `CategoriesPage` | `app/categories/page.js` | **Smart** | CRUD categories, inline form |
| `DocumentsPage` | `app/documents/page.js` | **Smart** | CRUD documents, search + phân trang, modal form phức tạp |

> **Nhận xét kiến trúc:** Toàn bộ logic nghiệp vụ được đặt trực tiếp trong các Page component — không có component con tái sử dụng cho Modal/Table/Toast. Phù hợp cho dự án nhỏ nhưng cần tách layer khi mở rộng.

---

## 3. QUẢN LÝ TRẠNG THÁI (STATE MANAGEMENT & PROPS)

### 3.1 Nhận xét chung

Dự án **không sử dụng Global State** (Redux / Zustand / Context). Toàn bộ state là **local component state** qua `useState`. Dữ liệu chia sẻ duy nhất giữa component qua **Props**: `profile` từ `LayoutWrapper` → `Topbar`.

### 3.2 State từng component

#### `LayoutWrapper.js`

| State | Kiểu | Mô tả |
|---|---|---|
| `profile` | `Object / null` | Dữ liệu profile admin nhận từ `/api/auth/profile` |
| `authChecked` | `Boolean` | Cờ chặn render UI cho đến khi xác thực xong |

#### `Topbar.js`

| State | Kiểu | Mô tả |
|---|---|---|
| `showNotif` | `Boolean` | Toggle dropdown thông báo |
| `showProfile` | `Boolean` | Toggle dropdown profile |

**Refs:** `notifRef`, `profileRef` — detect click bên ngoài để đóng dropdown.

#### `Dashboard` (app/page.js)

| State | Kiểu | Mô tả |
|---|---|---|
| `statsData` | `Object / null` | Số liệu thống kê từ API |
| `recentUsers` | `Array` | Tối đa 4 người dùng mới nhất |
| `recentRequests` | `Array` | Tối đa 3 ticket đang chờ xử lý |
| `loading` | `Boolean` | Trạng thái loading tổng |

#### `UsersPage`

| State | Kiểu | Mô tả |
|---|---|---|
| `users` | `Array` | Danh sách toàn bộ user |
| `loading` | `Boolean` | Trạng thái loading |
| `newUsersThisMonth` | `Number` | Số user mới trong tháng |
| `searchTerm` | `String` | Từ khoá tìm kiếm (filter client-side) |
| `roleFilter` | `String` | Lọc theo role (filter client-side) |
| `editModal` | `{open, user}` | Mở/đóng modal + dữ liệu user đang sửa |
| `formRole` | `String` | Role được chọn trong form sửa |
| `toast` | `String` | Toast notification (tự xoá sau 3s) |

#### `FAQPage`

| State | Kiểu | Mô tả |
|---|---|---|
| `faqs` | `Array` | Danh sách FAQ |
| `loading` | `Boolean` | Trạng thái loading |
| `showModal` | `Boolean` | Mở/đóng modal thêm/sửa FAQ |
| `editingId` | `Number / null` | ID FAQ đang sửa (null = thêm mới) |
| `formData` | `{question, answer}` | Dữ liệu form |
| `toast` | `String` | Toast notification |

#### `SupportRequestsPage`

| State | Kiểu | Mô tả |
|---|---|---|
| `tickets` | `Array` | Danh sách tất cả ticket |
| `loading` | `Boolean` | Trạng thái loading |
| `replyModal` | `{open, ticketId}` | Mở/đóng modal reply + ID ticket |
| `replyMsg` | `String` | Nội dung phản hồi trong modal |
| `toast` | `String` | Toast notification |

#### `CategoriesPage`

| State | Kiểu | Mô tả |
|---|---|---|
| `categories` | `Array` | Danh sách danh mục |
| `loading` | `Boolean` | Trạng thái loading |
| `formName` | `String` | Tên danh mục trong form inline |
| `editingId` | `Number / null` | ID đang sửa (null = thêm mới) |
| `toast` | `String` | Toast notification |

#### `DocumentsPage`

| State | Kiểu | Mô tả |
|---|---|---|
| `pageData` | `{content, totalPages, totalElements, number}` | Kết quả trang hiện tại (paginated) |
| `categories` | `Array` | Danh sách danh mục (dropdown form) |
| `loading` | `Boolean` | Trạng thái loading |
| `mostViewedDoc` | `String / null` | Tiêu đề văn bản xem nhiều nhất |
| `totalActive` | `Number` | Số văn bản còn hiệu lực |
| `searchTerm` | `String` | Từ khóa tìm kiếm |
| `currentPage` | `Number` | Trang hiện tại (zero-based) |
| `showModal` | `Boolean` | Mở/đóng modal thêm/sửa |
| `editingId` | `Number / null` | ID document đang sửa |
| `formData` | `{title, type, agency, date, categoryId, content, link, status}` | Dữ liệu form |
| `toast` | `String` | Toast notification |

### 3.3 Luồng Props cha → con

```
LayoutWrapper
    │
    ├── profile (Object) ─────────► Topbar
    │       ├── profile.fullname  →  displayName
    │       ├── profile.email     →  displayEmail
    │       └── profile.rolename  →  displayRole
    │
    ├── [không props] ────────────► Sidebar  (tự đọc usePathname())
    │
    └── {children} ───────────────► Page Components (độc lập, tự gọi API)
```

> **Lưu ý:** Các Page component hoàn toàn độc lập — không nhận props từ parent và tự gọi API. Pattern này có thể gây **gọi API trùng lặp** (ví dụ: `/api/legal-categories` được gọi cả từ `DocumentsPage` lẫn `CategoriesPage`).

---

## 4. TÍCH HỢP API & XỬ LÝ SIDE EFFECT

### 4.1 Cơ chế gọi API tập trung — `utils/api.js`

Toàn bộ project sử dụng một hàm duy nhất `apiFetch(endpoint, options)`:
- **Credentials:** Tự động thêm `credentials: "include"` — gửi/nhận Cookie (session token)
- **Content-Type:** Mặc định `application/json`
- **Error handling:** Parse JSON/text response, throw Error với `data.message` nếu `!response.ok`
- **Không dùng Axios** — sử dụng native Fetch API

### 4.2 Bảng tổng hợp API Calls

#### Authentication & Authorization

| Hook/Function | Method | API Endpoint | Dữ liệu gửi đi | Thành công | Lỗi |
|---|---|---|---|---|---|
| `LayoutWrapper` — `useEffect` | GET | `/api/auth/profile` | *(Cookie tự động)* | Lưu `profile`, hiển thị layout admin | Redirect → `/login` |
| `LayoutWrapper` — `useEffect` (role sai) | POST | `/api/auth/logout` | *(Cookie)* | Best-effort cleanup | Bỏ qua `.catch(() => {})` |
| `LoginPage` — `handleLogin` | POST | `/api/auth/login` | `{ username, password }` | Redirect → `/` | Set `error` state |
| `RegisterPage` — `handleRegister` | POST | `/api/auth/register` | `{ email, username, password }` | `success=true`, redirect → `/login` sau 2s | Set `error` state |
| `AcceptAccountContent` — `verifyToken` | GET | `/api/auth/accept_account?token={token}` | Query param `token` | `status="success"` | `status="error"` |
| `Topbar` — `handleLogout` | *(mock)* | *(không gọi API)* | — | Redirect → `/login` | — |

#### Dashboard

| Hook/Function | Method | API Endpoint | Dữ liệu gửi đi | Thành công | Lỗi |
|---|---|---|---|---|---|
| `fetchDashboardData` (Promise.all[0]) | GET | `/api/admin/dashboard/stats` | — | Lưu `statsData` | `console.error`, state null |
| `fetchDashboardData` (Promise.all[1]) | GET | `/api/auth/stats/recent-users` | — | Lưu 4 user đầu → `recentUsers` | `.catch(() => [])` fallback |
| `fetchDashboardData` (Promise.all[2]) | GET | `/api/support-request` | — | Lọc `status===0`, lưu 3 ticket → `recentRequests` | `.catch(() => [])` fallback |

#### Users Page

| Hook/Function | Method | API Endpoint | Dữ liệu gửi đi | Thành công | Lỗi |
|---|---|---|---|---|---|
| `fetchUsers` | GET | `/api/auth/users` | — | Lưu `users` array | `showToast(err.message)` |
| `fetchMonthlyStats` | GET | `/api/auth/stats/monthly-users?month={M}&year={Y}` | Query params | Lưu `newUsersThisMonth` | `console.warn` — bỏ qua |
| `handleUpdateRole` | PUT | `/api/auth/users/{userId}/role` | `{ role: formRole }` | Toast, đóng modal, `fetchUsers()` | `showToast(err.message)` |
| `handleDelete` | DELETE | `/api/auth/users/{id}` | — | Toast, `fetchUsers()` | `showToast(err.message)` |

#### FAQ Page

| Hook/Function | Method | API Endpoint | Dữ liệu gửi đi | Thành công | Lỗi |
|---|---|---|---|---|---|
| `fetchFaqs` | GET | `/api/faq` | — | Lưu `faqs` array | `showToast(err.message)` |
| `handleSave` (tạo mới) | POST | `/api/faq` | `{ question, answer }` | Toast, đóng modal, `fetchFaqs()` | `showToast(err.message)` |
| `handleSave` (cập nhật) | PUT | `/api/faq/{editingId}` | `{ question, answer }` | Toast, đóng modal, `fetchFaqs()` | `showToast(err.message)` |
| `handleDelete` | DELETE | `/api/faq/{id}` | — | Toast, `fetchFaqs()` | `showToast(err.message)` |

#### Support Requests Page

| Hook/Function | Method | API Endpoint | Dữ liệu gửi đi | Thành công | Lỗi |
|---|---|---|---|---|---|
| `fetchTickets` | GET | `/api/support-request` | — | Lưu `tickets` array | `showToast(err.message)` |
| `handleSendReply` | POST | `/api/support-request/{ticketId}/reply` | `{ replyMessage }` | Toast, đóng modal, `fetchTickets()` | `showToast(err.message)` |
| `handleDelete` | DELETE | `/api/support-request/{id}` | — | Toast, `fetchTickets()` | `showToast(err.message)` |
| `handleUpdateStatus` | PUT | `/api/support-request/{id}` | `{...ticket, status: newStatus}` | Toast, `fetchTickets()` | `showToast(err.message)` |

> **Lưu ý:** `handleUpdateStatus` gửi toàn bộ object ticket kèm `status` mới (không phải PATCH). Server cần xử lý idempotent.

#### Categories Page

| Hook/Function | Method | API Endpoint | Dữ liệu gửi đi | Thành công | Lỗi |
|---|---|---|---|---|---|
| `fetchCategories` | GET | `/api/legal-categories` | — | Lưu `categories` array | `showToast(err.message)` |
| `handleSave` (tạo mới) | POST | `/api/legal-categories` | `{ name: formName }` | Toast, reset form, `fetchCategories()` | `showToast(err.message)` |
| `handleSave` (cập nhật) | PUT | `/api/legal-categories/{editingId}` | `{ name: formName }` | Toast, reset form, `fetchCategories()` | `showToast(err.message)` |
| `handleDelete` | DELETE | `/api/legal-categories/{id}` | — | Toast, `fetchCategories()` | `showToast(err.message)` |

#### Documents Page

| Hook/Function | Method | API Endpoint | Dữ liệu gửi đi | Thành công | Lỗi |
|---|---|---|---|---|---|
| `fetchData` (Promise.all[0]) | GET | `/api/legal-documents/search?page={n}&size=10&keyword={kw}` | Query params | Lưu `pageData` (paginated) | `showToast(err.message)` |
| `fetchData` (Promise.all[1]) | GET | `/api/legal-categories` | — | Lưu `categories` (dropdown) | `showToast(err.message)` |
| `fetchData` (Promise.all[2]) | GET | `/api/legal-documents/getMaxcount` | — | Lưu `mostViewedDoc` | `showToast(err.message)` |
| `fetchData` (Promise.all[3]) | GET | `/api/legal-documents` | — | Lọc `d.status===true`, lưu `totalActive` | `showToast(err.message)` |
| `handleSave` (tạo mới) | POST | `/api/legal-documents` | `{ title, type, issuingAgency, issueDate, status, categoryId, content, link }` | Toast, đóng modal, `fetchData(currentPage)` | `showToast(err.message)` |
| `handleSave` (cập nhật) | PUT | `/api/legal-documents/{editingId}` | *(payload như trên)* | Toast, đóng modal, `fetchData(currentPage)` | `showToast(err.message)` |
| `handleDelete` | DELETE | `/api/legal-documents/{id}` | — | Toast, `fetchData(currentPage)` | `showToast(err.message)` |

> **Workaround cần sửa:** `fetchData` gọi 4 API song song bằng `Promise.all`, trong đó Promise[3] (`/api/legal-documents` không phân trang) chỉ dùng để đếm `status===true`. Đây là over-fetching cần thay bằng API stats riêng.

### 4.3 Phân tích xử lý bất đồng bộ

#### Pattern chuẩn áp dụng nhất quán

```javascript
const fetchXxx = async () => {
  setLoading(true);
  try {
    const data = await apiFetch("/api/xxx", { method: "GET" });
    setData(data || []); // Fallback rỗng nếu null
  } catch (err) {
    showToast(err.message || "Thông báo lỗi mặc định");
  } finally {
    setLoading(false); // Luôn tắt loading
  }
};
```

#### `useEffect` — Timing và Dependency

| Component | Dependency Array | Hành vi |
|---|---|---|
| Hầu hết pages | `[]` | Fetch một lần khi mount |
| `DocumentsPage` | `[currentPage]` | Re-fetch khi chuyển trang |
| `LayoutWrapper` | `[pathname, isAuthPage, router]` | Re-check auth mỗi khi route thay đổi |

#### `Promise.all` — Gọi song song

`Dashboard` và `DocumentsPage` dùng `Promise.all` để giảm tổng latency. Dashboard có thêm `.catch(() => [])` trên từng promise con — đảm bảo một API lỗi không làm vỡ toàn bộ.

#### `setTimeout` — UI Feedback

- `RegisterPage`: 2000ms delay trước khi redirect → user đọc được thông báo thành công
- `showToast()`: 3000ms tự xoá toast

#### Không dùng React Query / SWR

Sau mỗi mutation (POST/PUT/DELETE), component luôn **gọi lại toàn bộ list từ server** — không dùng optimistic update hay caching.

---

## 5. GHI CHÚ KỸ THUẬT & ĐIỂM CẦN CẢI THIỆN

| Hạng mục | Vấn đề phát hiện | Đề xuất |
|---|---|---|
| **Logout** | `Topbar.handleLogout` chỉ redirect, không gọi API → Cookie server không bị xóa | Gọi `POST /api/auth/logout` trước khi redirect |
| **Over-fetching** | `DocumentsPage` tải toàn bộ documents chỉ để đếm `status===true` | Thêm endpoint `/api/legal-documents/stats` |
| **FAQ Search** | Search input không bind state, không hoạt động | Thêm `useState(searchTerm)` + filter/debounce |
| **SR Filter** | Dropdown lọc trạng thái ticket không kết nối với state | Thêm `useState(statusFilter)` + `filter()` |
| **Global State** | `profile` chỉ truyền qua props 1 cấp | Dùng `React Context` nếu cần ở nhiều component |
| **Component reuse** | Toast, Modal, StatCard viết lại ở mỗi page | Tách ra `/components` dùng chung |
| **Notifications** | Dữ liệu thông báo là mock hardcode | Kết nối API thật hoặc WebSocket / SSE |
