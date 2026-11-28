"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, getUsername, logout } from "@/lib/api";

export default function AccountPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [characters, setCharacters] = useState([]);
  const [status, setStatus] = useState("loading");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [viewMode, setViewMode] = useState("grid"); // "grid" hoặc "table"
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const requireLogin = useCallback(() => {
    logout();
    router.replace("/dang-nhap");
  }, [router]);

  const loadCharacters = useCallback(async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const data = await callApi("/api/characters");
      setCharacters(data || []);
      setStatus("ready");
    } catch (error) {
      if (error.status === 401) {
        requireLogin();
        return;
      }
      setErrorMessage(error.message || "Không thể tải danh sách nhân vật.");
      setStatus("error");
    }
  }, [requireLogin]);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const user = await callApi("/api/auth/me");
        if (!active) return;
        setUsername(user.username || getUsername() || "");
        loadCharacters();
      } catch {
        if (!active) return;
        requireLogin();
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, [loadCharacters, requireLogin]);

  async function createCharacter(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrorMessage("");
    setSuccessMessage("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    try {
      const character = await callApi("/api/characters", "POST", data);
      setCharacters((current) => [...current, character]);
      setSuccessMessage(`Đã chiêu mộ thành công dũng sĩ "${character.name}"!`);
      form.reset();
      setTimeout(() => setSuccessMessage(""), 4500);
    } catch (error) {
      if (error.status === 401) {
        requireLogin();
        return;
      }
      setErrorMessage(error.message || "Không thể tạo nhân vật.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete(character) {
    if (busy) return;
    setPendingDeleteId(character.id);
    const ok = window.confirm(
      `Bạn có chắc chắn muốn xóa nhân vật "${character.name}" (Cấp ${character.level})? Thao tác này không thể khôi phục!`
    );
    if (!ok) {
      setPendingDeleteId(null);
      return;
    }

    try {
      await callApi(`/api/characters/${character.id}`, "DELETE");
      setCharacters((current) => current.filter((item) => item.id !== character.id));
      setSuccessMessage(`Đã xóa nhân vật "${character.name}".`);
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (error) {
      if (error.status === 401) {
        requireLogin();
        return;
      }
      window.alert(`Lỗi khi xóa nhân vật: ${error.message}`);
    } finally {
      setPendingDeleteId(null);
    }
  }

  async function signOut() {
    await logout();
    router.push("/");
  }

  const getClassBadgeClass = (className) => {
    switch ((className || "").toLowerCase()) {
      case "warrior":
        return "badge-warrior";
      case "mage":
        return "badge-mage";
      case "archer":
        return "badge-archer";
      default:
        return "badge-warrior";
    }
  };

  const getClassIcon = (className) => {
    switch ((className || "").toLowerCase()) {
      case "warrior":
        return "⚔";
      case "mage":
        return "✦";
      case "archer":
        return "🏹";
      default:
        return "✧";
    }
  };

  return (
    <main className="page-main">
      <div className="shell">
        <div className="account-top">
          <div>
            <span className="kicker">Đại bản doanh lữ hành</span>
            <h1 className="page-title" style={{ marginBottom: "0.2rem" }}>
              Quản lý nhân vật
            </h1>
            <p className="account-name">
              Chủ nhân tài khoản: <strong>{username || "Đang tải…"}</strong>
            </p>
          </div>
          <button
            type="button"
            className="button button-secondary"
            onClick={signOut}
            aria-label="Đăng xuất khỏi hệ thống"
          >
            Đăng xuất
          </button>
        </div>

        <div className="account-grid">
          {/* Panel Tạo Nhân Vật */}
          <section className="panel" aria-labelledby="heading-create-char">
            <h2 id="heading-create-char">Khởi tạo nhân vật</h2>
            <form onSubmit={createCharacter}>
              <label className="field">
                Tên dũng sĩ
                <input
                  name="name"
                  placeholder="Ví dụ: Lạc Long Quân"
                  required
                  minLength={2}
                  maxLength={50}
                  disabled={busy}
                />
                <small>Độ dài từ 2 đến 50 ký tự</small>
              </label>

              <label className="field">
                Lớp nhân vật
                <select name="class" defaultValue="Warrior" required disabled={busy}>
                  <option value="Warrior">⚔ Chiến Binh (Warrior) — Cận chiến, phòng thủ cao</option>
                  <option value="Mage">✦ Pháp Sư (Mage) — Ma thuật, trí tuệ cổ xưa</option>
                  <option value="Archer">🏹 Cung Thủ (Archer) — Tốc độ, tầm xạ chính xác</option>
                </select>
                <small>Mỗi lớp sở hữu đặc tính và phong cách chiến đấu riêng biệt</small>
              </label>

              <button type="submit" className="button" style={{ width: "100%", marginTop: "0.6rem" }} disabled={busy}>
                {busy ? "Đang triệu hồi…" : "Tạo nhân vật mới"}
              </button>

              {errorMessage && status !== "error" && (
                <p className="message message-error" role="alert">
                  <span>⚠</span> {errorMessage}
                </p>
              )}

              {successMessage && (
                <p className="message message-success" role="status">
                  <span>✔</span> {successMessage}
                </p>
              )}
            </form>
          </section>

          {/* Danh Sách Nhân Vật */}
          <section aria-live="polite" aria-busy={status === "loading"}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1rem",
                flexWrap: "wrap",
                gap: "0.8rem",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "1.45rem", fontFamily: "var(--font-display)" }}>
                Danh sách chiến binh ({characters.length})
              </h3>
              {characters.length > 0 && (
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className="button button-secondary"
                    style={{
                      minHeight: "34px",
                      padding: "0.25rem 0.75rem",
                      fontSize: "0.84rem",
                      background: viewMode === "grid" ? "var(--ink)" : "transparent",
                      color: viewMode === "grid" ? "var(--gold-light)" : "var(--ink)",
                    }}
                  >
                    Dạng thẻ
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className="button button-secondary"
                    style={{
                      minHeight: "34px",
                      padding: "0.25rem 0.75rem",
                      fontSize: "0.84rem",
                      background: viewMode === "table" ? "var(--ink)" : "transparent",
                      color: viewMode === "table" ? "var(--gold-light)" : "var(--ink)",
                    }}
                  >
                    Bảng chi tiết
                  </button>
                </div>
              )}
            </div>

            {status === "loading" && (
              <div className="loading-state">
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    border: "3px solid var(--line-gold)",
                    borderTopColor: "var(--gold)",
                    borderRadius: "50%",
                    margin: "0 auto 1rem",
                    animation: "spin 0.8s linear infinite",
                  }}
                />
                <p style={{ margin: 0, fontWeight: 600, color: "var(--ink-soft)" }}>
                  Đang lắng nghe tiếng gọi từ Sương Lĩnh…
                </p>
              </div>
            )}

            {status === "error" && (
              <div className="error-state">
                <p className="message-error" style={{ marginBottom: "1rem" }}>
                  {errorMessage}
                </p>
                <button type="button" className="button retry" onClick={loadCharacters}>
                  Tải lại danh sách
                </button>
              </div>
            )}

            {status === "ready" && characters.length === 0 && (
              <div className="empty-state">
                <h3>Vùng đất này đang trống vắng…</h3>
                <p>
                  Bạn chưa có nhân vật nào trong đội hình. Hãy dùng bảng bên cạnh để đặt tên và chiêu mộ dũng sĩ đầu tiên bước vào Sương Lĩnh!
                </p>
              </div>
            )}

            {/* Dạng thẻ bài (Card Grid) */}
            {status === "ready" && characters.length > 0 && viewMode === "grid" && (
              <div className="char-cards-grid">
                {characters.map((character) => (
                  <article className="hero-char-card" key={character.id}>
                    <div className="hero-char-card-header">
                      <div>
                        <h4 className="hero-char-name">{character.name}</h4>
                        <span style={{ fontSize: "0.85rem", color: "var(--muted)", fontWeight: 600 }}>
                          Cấp độ: {character.level}
                        </span>
                      </div>
                      <span className={`hero-char-class-badge ${getClassBadgeClass(character.class)}`}>
                        {getClassIcon(character.class)} {character.class}
                      </span>
                    </div>

                    <div className="hero-char-stats">
                      <div>
                        <span style={{ color: "var(--muted)", fontSize: "0.8rem", display: "block" }}>Sinh lực (HP)</span>
                        <strong style={{ color: "var(--rust)", fontSize: "1.05rem" }}>{character.hp}</strong>
                        <div className="hero-char-hp-bar">
                          <div
                            className="hero-char-hp-fill"
                            style={{ width: `${Math.min(100, Math.max(15, character.hp))}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <span style={{ color: "var(--muted)", fontSize: "0.8rem", display: "block" }}>Mã định danh</span>
                        <span style={{ color: "var(--ink-light)", fontFamily: "monospace", fontSize: "0.95rem" }}>
                          #{character.id}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.2rem" }}>
                      <button
                        type="button"
                        className="button button-danger"
                        aria-label={`Xóa nhân vật ${character.name}`}
                        disabled={pendingDeleteId === character.id}
                        onClick={() => confirmDelete(character)}
                      >
                        {pendingDeleteId === character.id ? "Đang xóa…" : "Xóa nhân vật"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Dạng bảng (Table View - giữ trọn vẹn test contract của Lab) */}
            {status === "ready" && characters.length > 0 && viewMode === "table" && (
              <div className="character-table-wrap">
                <table className="character-table">
                  <thead>
                    <tr>
                      <th scope="col">Tên nhân vật</th>
                      <th scope="col">Lớp</th>
                      <th scope="col" className="number">Cấp</th>
                      <th scope="col" className="number">HP</th>
                      <th scope="col">
                        <span className="sr-only">Thao tác</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {characters.map((character) => (
                      <tr key={character.id}>
                        <td>
                          <strong>{character.name}</strong>
                        </td>
                        <td>
                          <span
                            className={`hero-char-class-badge ${getClassBadgeClass(character.class)}`}
                            style={{ display: "inline-block", fontSize: "0.75rem" }}
                          >
                            {character.class}
                          </span>
                        </td>
                        <td className="number">{character.level}</td>
                        <td className="number" style={{ color: "var(--rust)", fontWeight: 700 }}>
                          {character.hp}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="button button-danger"
                            aria-label={`Xóa ${character.name}`}
                            disabled={pendingDeleteId === character.id}
                            onClick={() => confirmDelete(character)}
                          >
                            {pendingDeleteId === character.id ? "Đang xóa…" : "Xóa"}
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
      </div>
    </main>
  );
}
