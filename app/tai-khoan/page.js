"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, logout } from "@/lib/api";
import { formatDate, formatXu } from "@/lib/format";

export default function AccountPage() {
  const router = useRouter();

  // State
  const [profile, setProfile] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [classes, setClasses] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, error, ready
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Messages
  const [charError, setCharError] = useState("");
  const [charSuccess, setCharSuccess] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);

  const requireLogin = useCallback(async () => {
    await logout();
    router.replace("/dang-nhap");
  }, [router]);

  const loadData = useCallback(async () => {
    setStatus("loading");
    setCharError("");
    try {
      const [profileRes, charListRes, classesRes] = await Promise.all([
        callApi("/api/accounts/me"),
        callApi("/api/characters"),
        callApi("/api/classes"),
      ]);
      setProfile(profileRes);
      setCharacters(charListRes || []);
      setClasses(classesRes || []);
      setStatus("ready");
    } catch (error) {
      if (error.status === 401) {
        requireLogin();
        return;
      }
      setCharError(error.message || "Không thể tải dữ liệu tài khoản.");
      setStatus("error");
    }
  }, [requireLogin]);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const [profileRes, charListRes, classesRes] = await Promise.all([
          callApi("/api/accounts/me"),
          callApi("/api/characters"),
          callApi("/api/classes"),
        ]);
        if (!ignore) {
          setProfile(profileRes);
          setCharacters(charListRes || []);
          setClasses(classesRes || []);
          setStatus("ready");
        }
      } catch (error) {
        if (error.status === 401) {
          requireLogin();
          return;
        }
        if (!ignore) {
          setCharError(error.message || "Không thể tải dữ liệu tài khoản.");
          setStatus("error");
        }
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [requireLogin]);

  // Copy AccountCode
  async function copyAccountCode() {
    if (!profile?.accountCode) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(profile.accountCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Fallback if clipboard API is unavailable
    }
  }

  // Change Password
  async function handleChangePassword(e) {
    e.preventDefault();
    if (pwdBusy) return;
    setPwdError("");
    setPwdSuccess("");

    const form = e.currentTarget;
    const formData = new FormData(form);
    const currentPassword = formData.get("currentPassword");
    const newPassword = formData.get("newPassword");
    const confirmPassword = formData.get("confirmPassword");

    if (newPassword !== confirmPassword) {
      setPwdError("Mật khẩu nhập lại không khớp.");
      return;
    }

    if (!newPassword || newPassword.length < 6 || newPassword.length > 100) {
      setPwdError("Mật khẩu mới phải từ 6 đến 100 ký tự.");
      return;
    }

    setPwdBusy(true);
    try {
      await callApi("/api/accounts/me/password", "PUT", {
        currentPassword,
        newPassword,
      });
      setPwdSuccess("Đã đổi mật khẩu thành công!");
      form.reset();
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      setPwdError(err.message || "Không thể đổi mật khẩu.");
    } finally {
      setPwdBusy(false);
    }
  }

  // Create Character
  async function handleCreateCharacter(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setCharError("");
    setCharSuccess("");

    const form = e.currentTarget;
    const formData = new FormData(form);
    const name = formData.get("name")?.trim();
    const classId = parseInt(formData.get("classId"), 10);

    if (!name) {
      setCharError("Vui lòng nhập tên nhân vật.");
      setBusy(false);
      return;
    }

    if (!classId) {
      setCharError("Vui lòng chọn lớp nhân vật.");
      setBusy(false);
      return;
    }

    try {
      const newChar = await callApi("/api/characters", "POST", { name, classId });
      setCharacters((prev) => [...prev, newChar]);
      setCharSuccess(`Đã chiêu mộ nhân vật "${newChar.name}" thành công!`);
      form.reset();
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      setCharError(err.message || "Không thể tạo nhân vật.");
    } finally {
      setBusy(false);
    }
  }

  // Delete Character
  async function handleDeleteCharacter(char) {
    if (busy) return;
    const confirmed = window.confirm(`Xóa nhân vật ${char.name}? Không khôi phục được.`);
    if (!confirmed) return;

    setBusy(true);
    setCharError("");
    setCharSuccess("");
    try {
      await callApi(`/api/characters/${char.id}`, "DELETE");
      setCharacters((prev) => prev.filter((c) => c.id !== char.id));
      setCharSuccess(`Đã xóa nhân vật "${char.name}".`);
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      setCharError(err.message || "Không thể xóa nhân vật.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-main">
      <div className="shell">
        <div style={{ marginBottom: "2rem" }}>
          <span className="kicker">Khu vực cá nhân</span>
          <h1 className="page-title" style={{ margin: "0.2rem 0" }}>Hồ sơ người chơi</h1>
        </div>

        {status === "loading" && (
          <div className="panel" style={{ textAlign: "center", padding: "3rem 1rem" }}>
            <p style={{ color: "var(--muted)", margin: 0 }}>Đang tải dữ liệu hồ sơ từ máy chủ...</p>
          </div>
        )}

        {status === "error" && (
          <div className="panel panel-error" style={{ textAlign: "center", padding: "2rem 1rem", marginBottom: "2rem" }}>
            <p style={{ color: "var(--rust)", fontWeight: 600, marginBottom: "1rem" }}>{charError}</p>
            <button type="button" className="button button-secondary" onClick={loadData}>
              Tải lại trang
            </button>
          </div>
        )}

        {status === "ready" && profile && (
          <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
            {/* THẺ THÔNG TIN TÀI KHOẢN */}
            <section className="panel" aria-labelledby="heading-profile">
              <h2 id="heading-profile" style={{ fontSize: "1.35rem", marginBottom: "1.2rem", borderBottom: "1px solid var(--line)", paddingBottom: "0.6rem" }}>
                Thông tin tài khoản
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.2rem", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", textTransform: "uppercase" }}>Tên đăng nhập</div>
                  <strong style={{ fontSize: "1.15rem", color: "var(--ink)" }}>{profile.username}</strong>
                  <span style={{ marginLeft: "0.6rem", fontSize: "0.78rem", background: "rgba(212, 163, 71, 0.2)", color: "var(--gold-dark)", padding: "0.15rem 0.5rem", borderRadius: "4px", fontWeight: 700 }}>
                    {profile.role}
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", textTransform: "uppercase" }}>Mã tài khoản (GA)</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginTop: "0.2rem" }}>
                    <code style={{ fontSize: "1.3rem", fontWeight: 800, fontFamily: "monospace", color: "var(--gold-dark)", letterSpacing: "0.08em" }}>
                      {profile.accountCode}
                    </code>
                    <button
                      type="button"
                      onClick={copyAccountCode}
                      className="button button-secondary"
                      style={{ padding: "0.25rem 0.6rem", fontSize: "0.78rem" }}
                    >
                      {copied ? "Đã chép" : "Sao chép"}
                    </button>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", textTransform: "uppercase" }}>Số dư hiện tại</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.8rem", marginTop: "0.2rem" }}>
                    <strong style={{ fontSize: "1.3rem", color: "var(--moss)", fontFamily: "var(--font-display)" }}>
                      {formatXu(profile.balance)}
                    </strong>
                    <Link href="/nap-tien" className="button" style={{ padding: "0.3rem 0.8rem", fontSize: "0.82rem" }}>
                      Nạp thêm
                    </Link>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", textTransform: "uppercase" }}>Ngày tham gia</div>
                  <span style={{ fontSize: "0.95rem", color: "var(--ink)" }}>
                    {formatDate(profile.createdAt)}
                  </span>
                </div>
              </div>
            </section>

            {/* ĐỔI MẬT KHẨU & TẠO NHÂN VẬT (2 CỘT) */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "2rem" }}>
              {/* FORM ĐỔI MẬT KHẨU */}
              <section className="panel" aria-labelledby="heading-change-pwd">
                <h2 id="heading-change-pwd" style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>
                  Đổi mật khẩu
                </h2>
                <form onSubmit={handleChangePassword}>
                  <label className="field">
                    Mật khẩu hiện tại
                    <input
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Nhập mật khẩu đang dùng"
                      required
                      disabled={pwdBusy}
                    />
                  </label>
                  <label className="field">
                    Mật khẩu mới
                    <input
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Mật khẩu mới (6 - 100 ký tự)"
                      required
                      minLength={6}
                      maxLength={100}
                      disabled={pwdBusy}
                    />
                  </label>
                  <label className="field">
                    Nhập lại mật khẩu mới
                    <input
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Xác nhận mật khẩu mới"
                      required
                      minLength={6}
                      maxLength={100}
                      disabled={pwdBusy}
                    />
                  </label>
                  <button type="submit" className="button" style={{ width: "100%", marginTop: "0.5rem" }} disabled={pwdBusy}>
                    {pwdBusy ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                  </button>
                  {pwdError && (
                    <p className="message message-error" style={{ marginTop: "0.8rem" }}>
                      <span>⚠</span> {pwdError}
                    </p>
                  )}
                  {pwdSuccess && (
                    <p className="message message-success" style={{ marginTop: "0.8rem" }}>
                      <span>✔</span> {pwdSuccess}
                    </p>
                  )}
                </form>
              </section>

              {/* FORM TẠO NHÂN VẬT */}
              <section className="panel" aria-labelledby="heading-create-char">
                <h2 id="heading-create-char" style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>
                  Chiêu mộ nhân vật mới
                </h2>
                <form onSubmit={handleCreateCharacter}>
                  <label className="field">
                    Tên nhân vật
                    <input
                      name="name"
                      placeholder="Ví dụ: Arthur, Gandalf..."
                      required
                      minLength={2}
                      maxLength={50}
                      disabled={busy}
                    />
                    <small>Từ 2 đến 50 ký tự, không chứa ký tự đặc biệt</small>
                  </label>
                  <label className="field">
                    Lớp nhân vật
                    <select name="classId" required defaultValue="" disabled={busy}>
                      <option value="" disabled>-- Chọn một môn phái --</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} (HP: {cls.baseHp}, Công: {cls.baseAttack}, Thủ: {cls.baseDefense})
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="submit" className="button button-secondary" style={{ width: "100%", marginTop: "0.5rem" }} disabled={busy}>
                    {busy ? "Đang chiêu mộ..." : "Khởi tạo nhân vật"}
                  </button>
                  {charError && (
                    <p className="message message-error" style={{ marginTop: "0.8rem" }}>
                      <span>⚠</span> {charError}
                    </p>
                  )}
                  {charSuccess && (
                    <p className="message message-success" style={{ marginTop: "0.8rem" }}>
                      <span>✔</span> {charSuccess}
                    </p>
                  )}
                </form>
              </section>
            </div>

            {/* BẢNG DANH SÁCH NHÂN VẬT */}
            <section className="panel" aria-labelledby="heading-char-list">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
                <h2 id="heading-char-list" style={{ fontSize: "1.25rem", margin: 0 }}>
                  Danh sách dũng sĩ ({characters.length})
                </h2>
              </div>

              {characters.length === 0 ? (
                <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "var(--muted)" }}>
                  <p>Bạn chưa có nhân vật nào trong tay. Hãy chiêu mộ một dũng sĩ ở biểu mẫu bên trên để bắt đầu hành trình!</p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "560px" }}>
                    <thead>
                      <tr style={{ borderBottom: "2px solid var(--line-gold)", textAlign: "left", fontSize: "0.85rem", color: "var(--gold-dark)", textTransform: "uppercase" }}>
                        <th style={{ padding: "0.6rem 0.8rem" }}>Tên nhân vật</th>
                        <th style={{ padding: "0.6rem 0.8rem" }}>Lớp</th>
                        <th style={{ padding: "0.6rem 0.8rem", textAlign: "right" }}>Cấp</th>
                        <th style={{ padding: "0.6rem 0.8rem", textAlign: "right" }}>HP</th>
                        <th style={{ padding: "0.6rem 0.8rem", textAlign: "right" }}>Công</th>
                        <th style={{ padding: "0.6rem 0.8rem", textAlign: "right" }}>Thủ</th>
                        <th style={{ padding: "0.6rem 0.8rem", textAlign: "center" }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {characters.map((char) => (
                        <tr key={char.id} style={{ borderBottom: "1px solid var(--line)" }}>
                          <td style={{ padding: "0.8rem", fontWeight: 700, color: "var(--ink)" }}>{char.name}</td>
                          <td style={{ padding: "0.8rem" }}>
                            <span style={{ fontSize: "0.82rem", background: "rgba(13,30,33,0.06)", padding: "0.2rem 0.5rem", borderRadius: "4px" }}>
                              {char.className || char.classId}
                            </span>
                          </td>
                          <td style={{ padding: "0.8rem", textAlign: "right", fontWeight: 600 }}>{char.level}</td>
                          <td style={{ padding: "0.8rem", textAlign: "right", color: "var(--rust-light)", fontWeight: 600 }}>{char.hp}</td>
                          <td style={{ padding: "0.8rem", textAlign: "right", fontWeight: 600 }}>{char.attack}</td>
                          <td style={{ padding: "0.8rem", textAlign: "right", fontWeight: 600 }}>{char.defense}</td>
                          <td style={{ padding: "0.8rem", textAlign: "center" }}>
                            <button
                              type="button"
                              onClick={() => handleDeleteCharacter(char)}
                              disabled={busy}
                              style={{
                                background: "rgba(168, 72, 50, 0.1)",
                                color: "var(--rust)",
                                border: "1px solid rgba(168, 72, 50, 0.3)",
                                padding: "0.25rem 0.6rem",
                                borderRadius: "4px",
                                fontSize: "0.8rem",
                                cursor: "pointer",
                                fontWeight: 600,
                              }}
                            >
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
