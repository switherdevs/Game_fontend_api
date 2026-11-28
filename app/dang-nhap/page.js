"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, saveLogin } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [loginBusy, setLoginBusy] = useState(false);
  const [registerBusy, setRegisterBusy] = useState(false);
  const [loginMessage, setLoginMessage] = useState(null);
  const [registerMessage, setRegisterMessage] = useState(null);

  async function submitLogin(event) {
    event.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true); setLoginMessage(null);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await callApi("/api/auth/login", "POST", data);
      saveLogin(result.token, result.username);
      router.push("/tai-khoan");
    } catch (error) { setLoginMessage({ text: error.message, error: true }); }
    finally { setLoginBusy(false); }
  }

  async function submitRegister(event) {
    event.preventDefault();
    if (registerBusy) return;
    setRegisterBusy(true); setRegisterMessage(null);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const result = await callApi("/api/auth/register", "POST", data);
      setRegisterMessage({ text: `Đã tạo tài khoản ${result.username}. Hãy đăng nhập ở form bên cạnh`, error: false });
      form.reset();
    } catch (error) { setRegisterMessage({ text: error.message, error: true }); }
    finally { setRegisterBusy(false); }
  }

  return <main className="page-main"><div className="shell"><h1 className="page-title">Cánh cổng Sương Lĩnh</h1><p className="page-intro">Đăng nhập để trở về hành trình hoặc mở tài khoản mới.</p>
    <div className="auth-grid">
      <section className="panel"><h2>Đăng nhập</h2><form onSubmit={submitLogin}>
        <label className="field">Tên đăng nhập<input name="username" autoComplete="username" required minLength={3} maxLength={50}/></label>
        <label className="field">Mật khẩu<input name="password" type="password" autoComplete="current-password" required minLength={6} maxLength={100}/></label>
        <button className="button" disabled={loginBusy}>{loginBusy ? "Đang đăng nhập…" : "Đăng nhập"}</button>
        {loginMessage && <p className={`message ${loginMessage.error ? "message-error" : "message-success"}`} role="alert">{loginMessage.text}</p>}
      </form></section>
      <section className="panel"><h2>Tạo tài khoản</h2><form onSubmit={submitRegister}>
        <label className="field">Tên đăng nhập<input name="username" autoComplete="username" required minLength={3} maxLength={50}/><small>Từ 3 đến 50 ký tự.</small></label>
        <label className="field">Mật khẩu<input name="password" type="password" autoComplete="new-password" required minLength={6} maxLength={100}/><small>Từ 6 đến 100 ký tự.</small></label>
        <button className="button" disabled={registerBusy}>{registerBusy ? "Đang tạo…" : "Tạo tài khoản"}</button>
        {registerMessage && <p className={`message ${registerMessage.error ? "message-error" : "message-success"}`} role="alert">{registerMessage.text}</p>}
      </form></section>
    </div>
  </div></main>;
}
