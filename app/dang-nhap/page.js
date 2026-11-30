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
    setLoginBusy(true);
    setLoginMessage(null);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await callApi("/api/auth/login", "POST", data);
      saveLogin(result.token, result.username, result.role);
      if (result.role === "Admin") {
        router.push("/quan-tri");
      } else {
        router.push("/tai-khoan");
      }
    } catch (error) {
      setLoginMessage({ text: error.message || "Tên đăng nhập hoặc mật khẩu không đúng.", error: true });
    } finally {
      setLoginBusy(false);
    }
  }

  async function submitRegister(event) {
    event.preventDefault();
    if (registerBusy) return;
    setRegisterBusy(true);
    setRegisterMessage(null);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const result = await callApi("/api/auth/register", "POST", data);
      setRegisterMessage({
        text: `Đã tạo tài khoản ${result.username} — mã tài khoản ${result.accountCode}. Hãy đăng nhập ở form bên cạnh.`,
        error: false,
      });
      form.reset();
    } catch (error) {
      setRegisterMessage({ text: error.message || "Không thể tạo tài khoản.", error: true });
    } finally {
      setRegisterBusy(false);
    }
  }

  return (
    <main className="page-main">
      <div className="shell">
        <div style={{ textAlign: "center", maxWidth: "700px", margin: "0 auto 3rem" }}>
          <span className="kicker">Cánh cổng dẫn lối</span>
          <h1 className="page-title" style={{ margin: "0.2rem 0 0.8rem" }}>
            Cổng vào Sương Lĩnh
          </h1>
          <p className="page-intro" style={{ margin: "0 auto" }}>
            Đăng nhập để tiếp tục sứ mệnh cùng các dũng sĩ, hoặc mở cánh cửa tài khoản mới để khắc tên mình vào biên niên sử.
          </p>
          <p style={{ fontSize: "0.88rem", color: "var(--gold-dark)", marginTop: "0.8rem", fontWeight: 600 }}>
            Tài khoản này dùng chung cho web và game Unity.
          </p>
        </div>

        <div className="auth-grid">
          {/* Panel Đăng Nhập */}
          <section className="panel" aria-labelledby="heading-login">
            <h2 id="heading-login">Đăng nhập tài khoản</h2>
            <form onSubmit={submitLogin}>
              <label className="field">
                Tên đăng nhập
                <input
                  name="username"
                  autoComplete="username"
                  placeholder="Nhập tên tài khoản của bạn"
                  required
                  minLength={3}
                  maxLength={50}
                  disabled={loginBusy}
                />
              </label>

              <label className="field">
                Mật khẩu
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu an toàn"
                  required
                  minLength={6}
                  maxLength={100}
                  disabled={loginBusy}
                />
              </label>

              <button type="submit" className="button" style={{ width: "100%", marginTop: "0.6rem" }} disabled={loginBusy}>
                {loginBusy ? "Đang vượt sương gió…" : "Bước vào Sương Lĩnh"}
              </button>

              {loginMessage && (
                <p className={`message ${loginMessage.error ? "message-error" : "message-success"}`} role="alert">
                  <span>{loginMessage.error ? "⚠" : "✔"}</span> {loginMessage.text}
                </p>
              )}
            </form>
          </section>

          {/* Panel Đăng Ký */}
          <section className="panel" aria-labelledby="heading-register">
            <h2 id="heading-register">Mở tài khoản mới</h2>
            <form onSubmit={submitRegister}>
              <label className="field">
                Tên đăng nhập mới
                <input
                  name="username"
                  autoComplete="username"
                  placeholder="Ví dụ: HiepSiSuong"
                  required
                  minLength={3}
                  maxLength={50}
                  disabled={registerBusy}
                />
                <small>Quy định từ 3 đến 50 ký tự</small>
              </label>

              <label className="field">
                Mật khẩu khởi tạo
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Tối thiểu 6 ký tự bảo mật"
                  required
                  minLength={6}
                  maxLength={100}
                  disabled={registerBusy}
                />
                <small>Quy định độ dài từ 6 đến 100 ký tự</small>
              </label>

              <button
                type="submit"
                className="button button-secondary"
                style={{
                  width: "100%",
                  marginTop: "0.6rem",
                  color: "var(--ink)",
                  borderColor: "var(--gold)",
                  background: "var(--paper)",
                }}
                disabled={registerBusy}
              >
                {registerBusy ? "Đang khắc tên…" : "Tạo tài khoản mới"}
              </button>

              {registerMessage && (
                <p className={`message ${registerMessage.error ? "message-error" : "message-success"}`} role="alert">
                  <span>{registerMessage.error ? "⚠" : "✔"}</span> {registerMessage.text}
                </p>
              )}
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
