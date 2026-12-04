import Link from "next/link";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import NavLinks from "@/components/NavLinks";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-display",
  display: "swap",
});

export const metadata = {
  title: "Sương Lĩnh — Game nhập vai huyền thoại",
  description: "Khám phá vùng đất Sương Lĩnh huyền bí, chọn lớp nhân vật và bắt đầu hành trình RPG kỳ vĩ.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body className={`${plusJakartaSans.className} ${playfairDisplay.className}`}>
        <header className="site-header">
          <div className="shell header-inner">
            <Link className="brand" href="/" aria-label="Sương Lĩnh - Trang chủ">
              Sương Lĩnh
            </Link>
            <nav className="nav" aria-label="Điều hướng chính">
              <NavLinks />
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
