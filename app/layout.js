import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "Sương Lĩnh — Game nhập vai huyền thoại",
  description: "Khám phá vùng đất Sương Lĩnh huyền bí, chọn lớp nhân vật và bắt đầu hành trình RPG kỳ vĩ.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;0,800;0,900;1,600;1,700&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&subset=vietnamese,latin,latin-ext&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <header className="site-header">
          <div className="shell header-inner">
            <Link className="brand" href="/" aria-label="Sương Lĩnh - Trang chủ">
              Sương Lĩnh
            </Link>
            <nav className="nav" aria-label="Điều hướng chính">
              <Link href="/#lop">Ba lớp nhân vật</Link>
              <Link href="/dang-nhap">Đăng nhập</Link>
              <Link href="/tai-khoan">Quản lý nhân vật</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="shell footer-inner">
            <div className="footer-brand">
              <strong style={{ color: "var(--gold-light)", fontFamily: "var(--font-display)", letterSpacing: "0.04em" }}>Sương Lĩnh</strong>
              <p style={{ margin: "0.3rem 0 0", color: "#a5a39a", fontSize: "0.88rem" }}>
                Một hành trình RPG khởi nguồn từ sự lựa chọn của bạn.
              </p>
            </div>
            <div className="footer-links">
              <Link href="/dang-nhap">Tạo tài khoản</Link>
              <span style={{ opacity: 0.4, margin: "0 0.8rem" }}>|</span>
              <Link href="/tai-khoan">Nhân vật</Link>
              <span style={{ opacity: 0.4, margin: "0 0.8rem" }}>|</span>
              <Link href="/nguon-anh">Nguồn hình ảnh</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
