# Sương Lĩnh — Frontend (Next.js)

Website Next.js cho Game API ASM 1 / Lab 5–6. Hướng dẫn đầy đủ về cả Backend và Frontend nằm trong `D:\AI\Skibidi_API_game\README.md`.

## 1. Kiến trúc & trách nhiệm

| Thành phần | Trách nhiệm |
|---|---|
| Backend (`D:\AI\Skibidi_API_game`) | ASP.NET Core Web API (.NET 10, EF Core 9, MySQL `game_asm1`). Xử lý auth, nhân vật, nạp tiền, quản trị. Phục vụ đồng thời trình duyệt (cookie HttpOnly) và Unity (Bearer token). Chạy tại `http://localhost:5254`. |
| Frontend (`D:\AI\fegame`) | Next.js 16 App Router, React 19, JavaScript, CSS thuần. Giao diện người chơi: đăng ký/đăng nhập, nạp tiền, quản lý nhân vật, trang quản trị. Chạy tại `http://localhost:3000`. |

Frontend **không gọi trực tiếp MySQL**, mọi dữ liệu đi qua Backend qua `lib/api.js`.

## 2. Công nghệ sử dụng

- Next.js 16.4.6 (App Router), React 19.3.0, React DOM 19.3.0
- JavaScript, CSS thuần (CSS module không dùng), next/font/google (Plus Jakarta Sans 500/600/700, Playfair Display 600/700/800/900, latin+vietnamese)
- ESLint (eslint-config-next), Playwright (`@playwright/test`) cho kiểm thử trình duyệt
- Node.js + npm

## 3. Cấu trúc thư mục

```
D:\AI\fegame\  Frontend Next.js
  app/
    page.js               Trang chủ (giới thiệu lớp nhân vật)
    layout.js             Root layout, font + chủ thể trang
    globals.css           Biến màu, typography, thành phần chung
    tokens.css            Biến màu & thiết kế hệ thống
    page.module.css       (không được import — không dùng)
    dang-nhap/page.js     Đăng ký & đăng nhập
    nap-tien/page.js      Tạo & xem đơn nạp tiền
    nguon-anh/page.js     Ghi nguồn hình minh họa (SVG/CSS nội bộ)
    quan-tri/page.js      Quản trị: duyệt/từ chối đơn nạp, quản lý tài khoản & nhân vật
    tai-khoan/page.js     Xem/tạo/xóa nhân vật, đăng xuất
  components/
    NavLinks.js, PackageTable.js, ClassStats.js, DeferredSections.js
  lib/
    api.js                callApi fetch tập trung (credentials: include)
    format.js             Helpers định dạng tiền tệ / ngày
    bank-demo.js          Thông tin ngân hàng demo
  tests/
    api.test.js           Unit test API helper (node:test)
    e2e-lab8.test.js      Kịch bản E2E cần Backend thật (node:test)
    frontend-audit.test.js Kiểm thử trình duyệt (Playwright)
  public/                 favicon.ico
  playwright.config.mjs   Cấu hình Playwright (baseURL http://localhost:3000)
  eslint.config.mjs       Cấu hình ESLint
  next.config.mjs         Cấu hình Next.js
  package.json            Script: dev, build, start, lint, test
  .env.example            Mẫu NEXT_PUBLIC_API_URL (không đưa vào Git)
```

## 4. Yêu cầu cài đặt

- Windows/PowerShell, .NET 10 SDK (Backend), Node.js và npm (Frontend).
- MySQL đang chạy, database `game_asm1` đã tạo bằng migrations Backend.
- Backend phải chạy trước Frontend (Frontend gọi `http://localhost:5254`).

## 5. Biến môi trường

Sao chép mẫu rồi chỉnh:

```powershell
cd D:\AI\fegame
Copy-Item .env.example .env.local
```

Trong `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:5254
```

- Không dấu `/` cuối URL.
- Không lưu password, JWT key, token vào source.
- `.env.local`, `node_modules/`, `.next/` **không đưa vào Git/gói nộp** (xem `.gitignore`).

## 6. Khởi chạy

Mở hai terminal.

Terminal 1 — Backend:

```powershell
cd D:\AI\Skibidi_API_game
.\run-local.ps1
```

Nhập mật khẩu MySQL root và JWT signing key (≥32 ký tự, nhập ẩn) khi được hỏi. API chạy `http://localhost:5254`, Swagger `http://localhost:5254/swagger`.

Terminal 2 — Frontend:

```powershell
cd D:\AI\fegame
npm install
npm run dev
```

Mở `http://localhost:3000`. Chỉ truy cập qua `localhost`, không dùng `127.0.0.1` (CORS Backend chỉ cho phép chính xác `http://localhost:3000`).

## 7. Luồng kết nối API & xác thực

- `lib/api.js` là module duy nhất gọi `fetch` tới Backend, dùng `credentials: "include"` để trình duyệt tự động gửi cookie `token`.
- Backend đặt cookie `token` (HttpOnly, Secure ngoài dev, SameSite=Lax, Path=/，hạn 1 ngày) khi đăng nhập. Frontend **không đọc và không lưu token trong localStorage**.
- Frontend chỉ lưu `username` và `role` (không nhạy cảm) trong localStorage để hiển thị giao diện.
- Đăng xuất: gọi `POST /api/auth/logout`, xóa cookie tại Backend, xóa `username`/`role` ở localStorage.
- Unity / client gốc: dùng header `Authorization: Bearer <token>`, được trừ ra khỏi kiểm tra CSRF/Origin của cookie. Trình duyệt: kiểm tra Origin/Referer đối với yêu cầu có cookie.
- Các endpoint cần đăng nhập lấy Account ID từ JWT (cookie hoặc Bearer); client không chọn chủ sở hữu.

## 8. Cấu hình cơ sở dữ liệu

Backend dùng EF Core 9 + Pomelo MySQL, database `game_asm1`, cổng 3306, user `root`. Chuỗi kết nối và khóa JWT được cung cấp qua `run-local.ps1` vào biến môi trường tiến trình (`ConnectionStrings__Default`, `Jwt__Key`), không ghi vào source. Migration đã có sẵn trong `Migrations/`, không chạy lại nếu không cần.

## 9. Lệnh kiểm thử & xây dựng

Frontend (`D:\AI\fegame`):

```powershell
npm run lint      # ESLint
npm run build     # Next.js production build
npm test          # node:test (xem Giới hạn bên dưới)
npx playwright test --reporter=dot   # Kiểm thử trình duyệt (bắt buộc)
```

Backend (`D:\AI\Skibidi_API_game`):

```powershell
dotnet build
```

## 10. Giới hạn & vấn đềknown

- `npm test` chạy `node --test`, nhưng `tests/frontend-audit.test.js` dùng API Playwright (`@playwright/test`) nên bị crash khi trộn chung (`Playwright Test did not expect test.describe() to be called here`). Chạy riêng `npx playwright test` cho kiểm thử trình duyệt (26 tests đã pass). Các test E2E (`e2e-lab8.test.js`) cần Backend thật ở `http://localhost:5254` và MySQL.
- CORS Backend chỉ cho phép `http://localhost:3000`; đổi port Frontend sẽ cần cập nhật CORS & `baseURL`.
- Token được truyền bằng HttpOnly cookie (trình duyệt) hoặc Bearer (Unity), không qua localStorage — có rủi ro XSS nếu trang bị khai thác (lựa chọn theo bài lab).
- Trước khi nộp: giữ `.env.example`, loại `node_modules/` và `.next/` khỏi gói Frontend; loại `bin/`/`obj/` khỏi gói Backend. Không xóa database hoặc dữ liệu kiểm thử nếu chưa sao lưu.

## 11. Trang & API chính

| Route | Mục đích |
|---|---|
| `/` | Giới thiệu game & lớp nhân vật |
| `/dang-nhap` | Đăng ký & đăng nhập |
| `/nap-tien` | Tạo & theo dõi đơn nạp tiền |
| `/nguon-anh` | Ghi nguồn hình minh họa (SVG/CSS nội bộ, không ảnh bên ngoài) |
| `/quan-tri` | Duyệt/từ chối đơn nạp, quản lý tài khoản & nhân vật |
| `/tai-khoan` | Xem/tạo/xóa nhân vật, đăng xuất |

API công khai: `POST /api/auth/register`, `POST /api/auth/login`, `GET|POST /api/characters`, `GET /api/classes`, `GET|POST /api/topup-packages`. Các endpoint cần JWT (cookie hoặc Bearer) cho thao tác tài khoản, nhân vật, nạp tiền và quản trị.
