# Sương Lĩnh — Frontend

Web Next.js cho Game API ASM 1 / Lab 5–6. Hướng dẫn đầy đủ về cả Backend và Frontend nằm trong `D:\AI\Skibidi_API_game\README.md`.

## Chạy

```powershell
cd D:\AI\feGame
Copy-Item .env.example .env.local
npm install
npm run dev
```

Đặt `NEXT_PUBLIC_API_URL=http://localhost:5254` trong `.env.local`, chạy Backend trước tại `D:\AI\Skibidi_API_game` bằng `.\run-local.ps1`, rồi mở `http://localhost:3000`.

Chỉ dùng host `localhost`: Backend CORS chỉ cho phép `http://localhost:3000`.

## Trang và API

- `/` — giới thiệu game/lớp.
- `/dang-nhap` — đăng ký và đăng nhập.
- `/tai-khoan` — GET/tạo/xóa nhân vật, logout.
- `/nguon-anh` — ghi nguồn hình minh họa SVG/CSS tạo nội bộ.
- `lib/api.js` là module duy nhất gọi `fetch` tới Backend.

## Kiểm tra

```powershell
npm test
npm run lint
npm run build
```

Không lưu password, JWT key hoặc token vào source. `.env.local`, `.next` và `node_modules` không đưa vào Git/gói nộp.
