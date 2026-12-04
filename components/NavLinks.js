"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getRole, getToken, getUsername, logout } from "@/lib/api";

export default function NavLinks() {
  const pathname = usePathname();
  const router = useRouter();

  const [role, setRole] = useState(null);
  const [username, setUsername] = useState(null);

  // Layout của App Router không tải lại khi chuyển trang, nên phải đọc localStorage
  // trong useEffect và cho nó chạy lại mỗi khi đường dẫn đổi (usePathname làm phụ thuộc).
  useEffect(() => {
    // Defer để không setState đồng bộ ngay trong thân effect (tránh cascading render).
    queueMicrotask(() => {
      setRole(getRole());
      setUsername(getUsername());
    });
  }, [pathname]);

  function handleLogout() {
    logout();
    setRole(null);
    setUsername(null);
    router.push("/dang-nhap");
  }

  const isLoggedIn = Boolean(username) && Boolean(getToken());

  return (
    <>
      <Link href="/#lop">Ba lớp</Link>
      <Link href="/nap-tien">Nạp tiền</Link>
      <Link href="/tai-khoan">Tài khoản</Link>
      {role === "Admin" && <Link href="/quan-tri">Quản trị</Link>}
      {isLoggedIn ? (
        <button
          type="button"
          onClick={handleLogout}
          className="nav-btn-link"
          aria-label="Đăng xuất khỏi hệ thống"
        >
          Đăng xuất
        </button>
      ) : (
        <Link href="/dang-nhap">Đăng nhập</Link>
      )}
    </>
  );
}
