import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "Sương Lĩnh — Game nhập vai",
  description: "Khám phá vùng đất Sương Lĩnh, chọn lớp nhân vật và bắt đầu hành trình RPG.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>
        <header className="site-header">
          <div className="shell header-inner">
            <Link className="brand" href="/">Sương Lĩnh</Link>
            <nav className="nav" aria-label="Điều hướng chính">
              <Link href="/#lop">Ba lớp</Link>
              <Link href="/dang-nhap">Đăng nhập</Link>
              <Link href="/tai-khoan">Tài khoản</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="shell footer-inner">
            <span>Sương Lĩnh · Một hành trình bắt đầu từ lựa chọn của bạn.</span>
            <span><Link href="/dang-nhap">Tạo tài khoản</Link>　<Link href="/nguon-anh">Nguồn ảnh</Link></span>
          </div>
        </footer>
      </body>
    </html>
  );
}
