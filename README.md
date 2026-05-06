# Hệ thống Quản lý Văn bản Pháp luật

Ứng dụng web full-stack quản lý văn bản pháp luật, hỗ trợ tìm kiếm, phân loại, FAQ và help desk cho người dùng, kèm cổng quản trị dành cho Admin.

---

## Yêu cầu hệ thống

| Công cụ | Phiên bản tối thiểu |
|---|---|
| Java JDK | 17+ |
| Maven | 3.8+ (hoặc dùng `./mvnw` có sẵn) |
| Node.js | 18+ |
| npm | 9+ |
| MySQL | 8 |
| Redis | 6+ |
| Apache Kafka | 3+ (cần Zookeeper) |

---

## Cài đặt & Khởi chạy

> **Thứ tự khởi động:** MySQL → Redis → Kafka → Backend → Frontend(s)

### Bước 1 — Chuẩn bị database

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS ltw CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### Bước 2 — Khởi động dịch vụ nền

```bash
redis-server

zookeeper-server-start.sh config/zookeeper.properties
kafka-server-start.sh config/server.properties
```

### Bước 3 — Backend

```bash
cd back_end_api

./mvnw clean install -DskipTests
./mvnw spring-boot:run
```

API: `http://localhost:8080`  
Swagger UI: `http://localhost:8080/swagger-ui.html`

### Bước 4 — Frontend người dùng

```bash
cd front_end
npm install
npm run dev
```

Ứng dụng: `http://localhost:3000`

### Bước 5 — Frontend admin

```bash
cd front_end_admin
npm install
npm run dev -- -p 3001
```

Cổng admin: `http://localhost:3001`

---

## Cấu hình

### Backend — `back_end_api/src/main/resources/application.yml`

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/ltw
    username: root
    password: <mật_khẩu_mysql>

  data:
    redis:
      host: localhost
      port: 6379

  kafka:
    bootstrap-servers: localhost:9092

  mail:
    username: <gmail_của_bạn>@gmail.com
    password: <gmail_app_password> 

jwt:
  secretKey: <chuỗi_base64_ngẫu_nhiên>
  expiration: 2592000  

google:
  client-id: <google_oauth_client_id>
```

### Frontend — `.env.local` (tạo ở `front_end/` và `front_end_admin/`)

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

---

## Cấu trúc thư mục

```
LT_WEB/
├── back_end_api/                       
│   └── src/main/java/com/example/demo/
│       ├── config/                      
│       ├── controller/                  
│       ├── service/impl/                
│       ├── entity/                     
│       ├── repository/               
│       ├── model/dto/                
│       ├── convert/                   
│       └── filter/                     
│
├── front_end/                           
│   └── src/app/
│       ├── (auth)/                     
│       ├── documents/                   
│       ├── help/                        
│       ├── history/                   
│       ├── profile/                   
│       └── accept_account/             
│
└── front_end_admin/                   
    └── src/app/
        ├── login/                    
        ├── users/                      
        ├── documents/                 
        ├── categories/                  
        ├── faqs/                  
        └── support-requests/           
```

---

## API Endpoints

### Xác thực & Người dùng — `/api/auth`

| Method | Endpoint | Mô tả |
|---|---|---|
| `POST` | `/api/auth/register` | Đăng ký tài khoản mới (gửi email kích hoạt) |
| `POST` | `/api/auth/login` | Đăng nhập, nhận JWT cookie (HttpOnly) |
| `POST` | `/api/auth/forgot-password` | Gửi mật khẩu tạm thời qua email |
| `PUT` | `/api/auth/update-password` | Đổi mật khẩu (yêu cầu đăng nhập) |
| `GET` | `/api/auth/accept_account?token=` | Kích hoạt tài khoản qua link email |
| `GET` | `/api/auth/re-send-token?email=` | Gửi lại email xác thực |
| `GET` | `/api/auth/profile` | Thông tin người dùng hiện tại |
| `GET` | `/api/auth/users` | Danh sách tất cả người dùng (Admin) |
| `PUT` | `/api/auth/users/{id}/role` | Cập nhật vai trò người dùng |
| `DELETE` | `/api/auth/users/{id}` | Xóa người dùng |

### Văn bản pháp lý — `/api/legal-documents`

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/legal-documents` | Lấy tất cả văn bản |
| `GET` | `/api/legal-documents/{id}` | Chi tiết văn bản (tăng lượt xem) |
| `GET` | `/api/legal-documents/search` | Tìm kiếm nâng cao, phân trang (`keyword`, `type`, `agency`, `year`, `page`, `size`) |
| `GET` | `/api/legal-documents/getMaxcount` | Văn bản xem nhiều nhất |
| `POST` | `/api/legal-documents` | Tạo văn bản mới (tự động sinh PDF) |
| `PUT` | `/api/legal-documents/{id}` | Cập nhật văn bản |
| `DELETE` | `/api/legal-documents/{id}` | Xóa văn bản |

### Danh mục — `/api/legal-categories`

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/legal-categories` | Tất cả danh mục |
| `GET` | `/api/legal-categories/{id}` | Chi tiết danh mục |
| `POST` | `/api/legal-categories` | Tạo danh mục |
| `PUT` | `/api/legal-categories/{id}` | Cập nhật danh mục |
| `DELETE` | `/api/legal-categories/{id}` | Xóa danh mục |

### FAQ — `/api/faq`

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/faq` | Tất cả câu hỏi |
| `GET` | `/api/faq/{id}` | Chi tiết câu hỏi |
| `POST` | `/api/faq` | Tạo câu hỏi |
| `PUT` | `/api/faq/{id}` | Cập nhật câu hỏi |
| `DELETE` | `/api/faq/{id}` | Xóa câu hỏi |

### Yêu cầu hỗ trợ — `/api/support-request`

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/support-request` | Tất cả ticket |
| `GET` | `/api/support-request/{id}` | Chi tiết ticket |
| `POST` | `/api/support-request` | Tạo ticket mới |
| `PUT` | `/api/support-request/{id}` | Cập nhật ticket |
| `DELETE` | `/api/support-request/{id}` | Xóa ticket |
| `POST` | `/api/support-request/{id}/reply` | Admin phản hồi qua email (tự động chuyển trạng thái → RESOLVED) |

**Trạng thái ticket:**

| Giá trị | Ý nghĩa |
|---|---|
| `0` / `null` | PENDING — Chờ xử lý |
| `1` | IN_PROGRESS — Đang xử lý |
| `2` | RESOLVED — Đã giải quyết |

### Dashboard Admin — `/api/admin/dashboard`

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/admin/dashboard/stats` | 10 chỉ số thống kê hệ thống |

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

## Tính năng

| Tính năng | Mô tả |
|---|---|
| Xác thực | JWT lưu trong HTTP-only Cookie (SameSite=Lax), thời hạn 30 ngày |
| Google OAuth | Đăng nhập bằng tài khoản Google |
| Kích hoạt tài khoản | Link xác thực qua email, token hết hạn sau 24 giờ |
| Tìm kiếm văn bản | Theo từ khóa, loại, cơ quan ban hành, năm ban hành — có phân trang |
| Xuất PDF | Tự động sinh file PDF khi tạo văn bản mới |
| Gửi email | Xác nhận đăng ký, quên mật khẩu, phản hồi ticket hỗ trợ |
| Phân quyền | Vai trò USER và ADMIN, bảo vệ route bằng Spring Security + JWT |
| File upload | Hỗ trợ file tối đa 20MB |
| WebSocket | Chat (cấu hình có sẵn) |

---

## Scripts

### Backend

```bash
./mvnw clean install          
./mvnw spring-boot:run        
./mvnw test                  
./mvnw clean package      
java -jar target/demo-0.0.1-SNAPSHOT.jar
```

### Frontend

```bash
npm run dev      
npm run build    
npm start        
npm run lint    
```

---

## Build Production

### Backend

```bash
cd back_end_api
./mvnw clean package -DskipTests
java -jar target/demo-0.0.1-SNAPSHOT.jar
```

### Frontend người dùng

```bash
cd front_end
npm run build
npm start
```

### Frontend admin

```bash
cd front_end_admin
npm run build
npm start -- -p 3001
```

---

## Stack công nghệ

### Backend

| Thư viện | Mục đích |
|---|---|
| Spring Boot 3.5.5 | Framework chính |
| Spring Security | Xác thực & phân quyền |
| Spring Data JPA + Hibernate | ORM, kết nối MySQL |
| JJWT 0.11.5 | Tạo và xác thực JWT |
| Spring Data Redis | Cache |
| Spring Kafka | Message queue |
| Spring Mail | Gửi email SMTP |
| OpenPDF | Sinh file PDF |
| Apache POI | Xử lý Excel |
| ModelMapper | Chuyển đổi DTO ↔ Entity |
| Lombok | Giảm boilerplate code |
| OpenAPI / Swagger | Tài liệu API tự động |

### Frontend

| Thư viện | Mục đích |
|---|---|
| Next.js 16 | Framework React (App Router) |
| React 19 | UI library |
| Lucide React | Bộ icon |
| @react-oauth/google | Google OAuth |
| ESLint | Kiểm tra code |

---

## Lưu ý bảo mật khi deploy production

| # | Vấn đề | Cần làm |
|---|---|---|
| 1 | JWT Cookie `secure=false` | Đổi thành `secure=true`, bắt buộc HTTPS |
| 2 | Mật khẩu DB hardcode trong `application.yml` | Dùng biến môi trường hoặc Spring Cloud Config |
| 3 | Gmail App Password trong config | Chuyển sang biến môi trường |
| 4 | JWT secret key trong config | Chuyển sang biến môi trường |
| 5 | Google Client ID trong config | Chuyển sang biến môi trường |
