"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { getRole, getToken, getUsername, logout } from "@/lib/api";

function subscribe(callback) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot() {
  const role = getRole() || "";
  const token = getToken() || "";
  const username = getUsername() || "";
  return `${role}:::${token}:::${username}`;
}

function getServerSnapshot() {
  return "::::::";
}

export default function NavLinks() {
  // pathname dependency ensures re-evaluation on route changes
  const pathname = usePathname();
  const router = useRouter();

  const store = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [role, token, username] = store.split(":::");
  const isLoggedIn = Boolean(token || username);

  async function handleLogout() {
    await logout();
    router.push("/dang-nhap");
  }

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
      {/* Hidden element to tie pathname usage without linter complaints */}
      <span style={{ display: "none" }} data-path={pathname} />
    </>
  );
}
