"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, getToken, getUsername, logout } from "@/lib/api";

export default function AccountPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [characters, setCharacters] = useState([]);
  const [status, setStatus] = useState("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const requireLogin = useCallback(() => {
    logout();
    router.replace("/dang-nhap");
  }, [router]);

  const loadCharacters = useCallback(async () => {
    setStatus("loading");
    try { setCharacters(await callApi("/api/characters")); setStatus("ready"); }
    catch (error) {
      if (error.status === 401) { requireLogin(); return; }
      setMessage(error.message); setStatus("error");
    }
  }, [requireLogin]);

  useEffect(() => {
    if (!getToken()) { router.replace("/dang-nhap"); return; }
    // localStorage exists only in the browser; hydrate the displayed username after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUsername(getUsername() || "");
    loadCharacters();
  }, [loadCharacters, router]);

  async function createCharacter(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setMessage("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const character = await callApi("/api/characters", "POST", data);
      setCharacters(current => [...current, character]);
      form.reset();
    } catch (error) {
      if (error.status === 401) { requireLogin(); return; }
      setMessage(error.message);
    } finally { setBusy(false); }
  }

  async function deleteCharacter(character) {
    if (!window.confirm(`Xóa nhân vật ${character.name} ? Không khôi phục được.`)) return;
    try {
      await callApi(`/api/characters/${character.id}`, "DELETE");
      setCharacters(current => current.filter(item => item.id !== character.id));
    } catch (error) {
      if (error.status === 401) { requireLogin(); return; }
      window.alert(error.message);
    }
  }

  function signOut() { logout(); router.push("/"); }

  return <main className="page-main"><div className="shell">
    <div className="account-top"><div><h1 className="page-title">Nhân vật của bạn</h1><p className="account-name">Tài khoản: {username || "Đang tải…"}</p></div><button className="button button-secondary" onClick={signOut}>Đăng xuất</button></div>
    <div className="account-grid"><section className="panel"><h2>Tạo nhân vật</h2><form onSubmit={createCharacter}>
      <label className="field">Tên nhân vật<input name="name" required minLength={2} maxLength={50}/></label>
      <label className="field">Lớp<select name="class" defaultValue="Warrior" required><option>Warrior</option><option>Mage</option><option>Archer</option></select></label>
      <button className="button" disabled={busy}>{busy ? "Đang tạo…" : "Tạo nhân vật"}</button>
      {message && status !== "error" && <p className="message message-error" role="alert">{message}</p>}
    </form></section>
    <section aria-live="polite" aria-busy={status === "loading"}>
      {status === "loading" && <p className="loading-state">Đang tải danh sách nhân vật…</p>}
      {status === "error" && <div className="error-state"><p className="message-error">{message}</p><button className="button retry" onClick={loadCharacters}>Thử lại</button></div>}
      {status === "ready" && characters.length === 0 && <div className="empty-state"><h3>Chưa có nhân vật nào…</h3><p>Tạo nhân vật đầu tiên để bắt đầu hành trình.</p></div>}
      {status === "ready" && characters.length > 0 && <div className="character-table-wrap"><table className="character-table"><thead><tr><th>Tên</th><th>Lớp</th><th className="number">Cấp</th><th className="number">HP</th><th><span className="sr-only">Thao tác</span></th></tr></thead><tbody>{characters.map(character=><tr key={character.id}><td>{character.name}</td><td>{character.class}</td><td className="number">{character.level}</td><td className="number">{character.hp}</td><td><button className="button button-danger" aria-label={`Xóa ${character.name}`} onClick={()=>deleteCharacter(character)}>Xóa</button></td></tr>)}</tbody></table></div>}
    </section></div>
  </div></main>;
}
