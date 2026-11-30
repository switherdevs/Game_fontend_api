"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, getRole, getToken, logout } from "@/lib/api";
import { formatDate, formatVnd, formatXu } from "@/lib/format";

export default function AdminPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("topups"); // topups, accounts, characters
  const [isForbidden, setIsForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState(null);

  // In-page modals state
  const [approveTarget, setApproveTarget] = useState(null);    // order to approve
  const [rejectTarget, setRejectTarget] = useState(null);      // order to reject
  const [rejectNote, setRejectNote] = useState("");
  const [rejectNoteError, setRejectNoteError] = useState("");
  const [deleteCharTarget, setDeleteCharTarget] = useState(null); // character to delete
  const [modalError, setModalError] = useState("");

  // Tab 1: Topup orders
  const [topupFilter, setTopupFilter] = useState("Pending"); // Pending, Approved, Rejected, Cancelled, All
  const [orders, setOrders] = useState([]);

  // Tab 2: Accounts
  const [accounts, setAccounts] = useState([]);

  // Tab 3: Characters
  const [characters, setCharacters] = useState([]);

  const requireLogin = useCallback(async () => {
    await logout();
    router.replace("/dang-nhap");
  }, [router]);

  const loadTopups = useCallback(async (filter) => {
    try {
      const query = filter && filter !== "All" ? `?status=${filter}` : "";
      const data = await callApi(`/api/admin/topups${query}`);
      setOrders(data || []);
      setIsForbidden(false);
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      if (err.status === 403) {
        setIsForbidden(true);
      }
    } finally {
      setLoading(false);
    }
  }, [requireLogin]);

  const loadAccounts = useCallback(async () => {
    try {
      const data = await callApi("/api/admin/accounts");
      setAccounts(data || []);
      setIsForbidden(false);
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      if (err.status === 403) {
        setIsForbidden(true);
      }
    } finally {
      setLoading(false);
    }
  }, [requireLogin]);

  const loadCharacters = useCallback(async () => {
    try {
      const data = await callApi("/api/admin/characters");
      setCharacters(data || []);
      setIsForbidden(false);
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      if (err.status === 403) {
        setIsForbidden(true);
      }
    } finally {
      setLoading(false);
    }
  }, [requireLogin]);

  useEffect(() => {
    const token = getToken();
    const role = getRole();
    if (!token && !role) {
      router.replace("/dang-nhap");
      return;
    }

    let ignore = false;
    async function fetchData() {
      try {
        if (activeTab === "topups") {
          const query = topupFilter && topupFilter !== "All" ? `?status=${topupFilter}` : "";
          const data = await callApi(`/api/admin/topups${query}`);
          if (!ignore) {
            setOrders(data || []);
            setIsForbidden(false);
          }
        } else if (activeTab === "accounts") {
          const data = await callApi("/api/admin/accounts");
          if (!ignore) {
            setAccounts(data || []);
            setIsForbidden(false);
          }
        } else if (activeTab === "characters") {
          const data = await callApi("/api/admin/characters");
          if (!ignore) {
            setCharacters(data || []);
            setIsForbidden(false);
          }
        }
      } catch (err) {
        if (err.status === 401) {
          requireLogin();
          return;
        }
        if (err.status === 403 && !ignore) {
          setIsForbidden(true);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchData();
    return () => {
      ignore = true;
    };
  }, [activeTab, topupFilter, requireLogin, router]);

  // Approve Order
  function openApproveModal(order) {
    if (actionBusyId) return;
    setModalError("");
    setApproveTarget(order);
  }

  async function handleConfirmApprove() {
    if (!approveTarget || actionBusyId) return;
    setActionBusyId(approveTarget.id);
    setModalError("");
    try {
      await callApi(`/api/admin/topups/${approveTarget.id}/approve`, "PUT");
      const id = approveTarget.id;
      setApproveTarget(null);
      if (topupFilter === "Pending") {
        setOrders((prev) => prev.filter((o) => o.id !== id));
      } else {
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? { ...o, status: "Approved" } : o))
        );
      }
    } catch (err) {
      setModalError(err.message || "Không thể duyệt đơn nạp.");
      if (err.status === 409) {
        setApproveTarget(null);
        await loadTopups(topupFilter);
      }
    } finally {
      setActionBusyId(null);
    }
  }

  // Reject Order
  function openRejectModal(order) {
    if (actionBusyId) return;
    setRejectNote("");
    setRejectNoteError("");
    setModalError("");
    setRejectTarget(order);
  }

  async function handleConfirmReject() {
    if (!rejectTarget || actionBusyId) return;
    if (!rejectNote.trim()) {
      setRejectNoteError("Vui lòng nhập lý do từ chối.");
      return;
    }
    setActionBusyId(rejectTarget.id);
    setRejectNoteError("");
    setModalError("");
    try {
      await callApi(`/api/admin/topups/${rejectTarget.id}/reject`, "PUT", { note: rejectNote.trim() });
      const id = rejectTarget.id;
      const note = rejectNote.trim();
      setRejectTarget(null);
      setRejectNote("");
      if (topupFilter === "Pending") {
        setOrders((prev) => prev.filter((o) => o.id !== id));
      } else {
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? { ...o, status: "Rejected", note } : o))
        );
      }
    } catch (err) {
      setModalError(err.message || "Không thể từ chối đơn nạp.");
      if (err.status === 409) {
        setRejectTarget(null);
        await loadTopups(topupFilter);
      }
    } finally {
      setActionBusyId(null);
    }
  }

  // Delete Character
  function openDeleteCharModal(char) {
    if (actionBusyId) return;
    setModalError("");
    setDeleteCharTarget(char);
  }

  async function handleConfirmDeleteChar() {
    if (!deleteCharTarget || actionBusyId) return;
    setActionBusyId(deleteCharTarget.id);
    setModalError("");
    try {
      await callApi(`/api/admin/characters/${deleteCharTarget.id}`, "DELETE");
      const id = deleteCharTarget.id;
      setDeleteCharTarget(null);
      setCharacters((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setModalError(err.message || "Không thể xóa nhân vật.");
    } finally {
      setActionBusyId(null);
    }
  }

  const renderStatusBadge = (orderStatus) => {
    switch (orderStatus) {
      case "Pending":
        return <span style={{ background: "rgba(212, 163, 71, 0.2)", color: "var(--gold-dark)", padding: "0.2rem 0.5rem", borderRadius: "4px", fontWeight: 700, fontSize: "0.78rem" }}>Chờ duyệt</span>;
      case "Approved":
        return <span style={{ background: "rgba(95, 116, 84, 0.2)", color: "var(--moss)", padding: "0.2rem 0.5rem", borderRadius: "4px", fontWeight: 700, fontSize: "0.78rem" }}>Đã duyệt</span>;
      case "Rejected":
        return <span style={{ background: "rgba(168, 72, 50, 0.2)", color: "var(--rust)", padding: "0.2rem 0.5rem", borderRadius: "4px", fontWeight: 700, fontSize: "0.78rem" }}>Từ chối</span>;
      case "Cancelled":
        return <span style={{ background: "rgba(13, 30, 33, 0.1)", color: "var(--muted)", padding: "0.2rem 0.5rem", borderRadius: "4px", fontWeight: 700, fontSize: "0.78rem" }}>Đã hủy</span>;
      default:
        return <span>{orderStatus}</span>;
    }
  };

  // If 403 Forbidden
  if (isForbidden) {
    return (
      <main className="page-main">
        <div className="shell">
          <div className="panel panel-error" style={{ textAlign: "center", padding: "3rem 1.5rem", maxWidth: "600px", margin: "3rem auto" }}>
            <span style={{ fontSize: "2.5rem", display: "block", marginBottom: "1rem" }}>⛔</span>
            <h1 style={{ fontSize: "1.5rem", color: "var(--rust)", marginBottom: "0.8rem" }}>
              Trang này chỉ dành cho quản trị viên
            </h1>
            <p style={{ color: "var(--muted)", marginBottom: "1.8rem" }}>
              Bạn không có quyền hạn truy cập khu vực quản trị hệ thống Sương Lĩnh.
            </p>
            <Link href="/" className="button">
              Về trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page-main">
      <div className="shell">
        <div style={{ marginBottom: "2rem" }}>
          <span className="kicker">Hệ thống kiểm soát</span>
          <h1 className="page-title" style={{ margin: "0.2rem 0" }}>Bảng điều khiển Quản trị</h1>
        </div>

        {/* 3 TAB CHUYỂN ĐỔI */}
        <div style={{ display: "flex", gap: "0.5rem", borderBottom: "2px solid var(--line)", marginBottom: "1.8rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setActiveTab("topups")}
            style={{
              padding: "0.6rem 1.2rem",
              background: activeTab === "topups" ? "var(--ink)" : "transparent",
              color: activeTab === "topups" ? "var(--paper)" : "var(--ink)",
              border: "none",
              borderRadius: "4px 4px 0 0",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "0.95rem",
            }}
          >
            Đơn nạp tiền
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("accounts")}
            style={{
              padding: "0.6rem 1.2rem",
              background: activeTab === "accounts" ? "var(--ink)" : "transparent",
              color: activeTab === "accounts" ? "var(--paper)" : "var(--ink)",
              border: "none",
              borderRadius: "4px 4px 0 0",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "0.95rem",
            }}
          >
            Tài khoản
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("characters")}
            style={{
              padding: "0.6rem 1.2rem",
              background: activeTab === "characters" ? "var(--ink)" : "transparent",
              color: activeTab === "characters" ? "var(--paper)" : "var(--ink)",
              border: "none",
              borderRadius: "4px 4px 0 0",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "0.95rem",
            }}
          >
            Nhân vật
          </button>
        </div>

        {/* NỘI DUNG TAB 1: ĐƠN NẠP */}
        {activeTab === "topups" && (
          <section className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.2rem", flexWrap: "wrap", gap: "1rem" }}>
              <h2 style={{ fontSize: "1.25rem", margin: 0 }}>Quản lý Đơn nạp ({orders.length})</h2>
              {/* BỘ LỌC TRẠNG THÁI */}
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {[
                  { key: "Pending", label: "Chờ duyệt" },
                  { key: "Approved", label: "Đã duyệt" },
                  { key: "Rejected", label: "Từ chối" },
                  { key: "Cancelled", label: "Đã hủy" },
                  { key: "All", label: "Tất cả" },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setTopupFilter(f.key)}
                    style={{
                      padding: "0.3rem 0.7rem",
                      background: topupFilter === f.key ? "var(--gold)" : "rgba(13,30,33,0.06)",
                      color: topupFilter === f.key ? "var(--ink)" : "var(--muted)",
                      border: "none",
                      borderRadius: "4px",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--muted)" }}>Đang tải danh sách đơn...</div>
            ) : orders.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--muted)" }}>Không có đơn nạp nào theo tiêu chí lọc này.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "820px" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--line-gold)", textAlign: "left", fontSize: "0.82rem", color: "var(--gold-dark)", textTransform: "uppercase" }}>
                      <th style={{ padding: "0.6rem 0.6rem" }}>Mã đơn</th>
                      <th style={{ padding: "0.6rem 0.6rem" }}>Tài khoản</th>
                      <th style={{ padding: "0.6rem 0.6rem" }}>Gói</th>
                      <th style={{ padding: "0.6rem 0.6rem", textAlign: "right" }}>Số tiền</th>
                      <th style={{ padding: "0.6rem 0.6rem", textAlign: "right" }}>Xu</th>
                      <th style={{ padding: "0.6rem 0.6rem" }}>Nội dung CK</th>
                      <th style={{ padding: "0.6rem 0.6rem" }}>Thời gian</th>
                      <th style={{ padding: "0.6rem 0.6rem", textAlign: "center" }}>Trạng thái</th>
                      <th style={{ padding: "0.6rem 0.6rem", textAlign: "center" }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} style={{ borderBottom: "1px solid var(--line)" }}>
                        <td style={{ padding: "0.6rem", fontWeight: 700 }}>#{o.id}</td>
                        <td style={{ padding: "0.6rem" }}>
                          <div><strong>{o.username}</strong></div>
                          <code style={{ fontSize: "0.78rem", color: "var(--muted)", fontFamily: "monospace" }}>{o.accountCode}</code>
                        </td>
                        <td style={{ padding: "0.6rem" }}>{o.packageName}</td>
                        <td style={{ padding: "0.6rem", textAlign: "right", fontWeight: 600 }}>{formatVnd(o.amount)}</td>
                        <td style={{ padding: "0.6rem", textAlign: "right", color: "var(--gold-dark)", fontWeight: 700 }}>{formatXu(o.xuReceived)}</td>
                        <td style={{ padding: "0.6rem" }}>
                          <code style={{ background: "rgba(212,163,71,0.15)", padding: "0.15rem 0.4rem", borderRadius: "3px", fontFamily: "monospace", fontSize: "0.85rem" }}>
                            {o.transferContent}
                          </code>
                        </td>
                        <td style={{ padding: "0.6rem", fontSize: "0.82rem" }}>{formatDate(o.createdAt)}</td>
                        <td style={{ padding: "0.6rem", textAlign: "center" }}>{renderStatusBadge(o.status)}</td>
                        <td style={{ padding: "0.6rem", textAlign: "center" }}>
                          {o.status === "Pending" ? (
                            <div style={{ display: "flex", gap: "0.3rem", justifyContent: "center" }}>
                              <button
                                type="button"
                                onClick={() => openApproveModal(o)}
                                disabled={actionBusyId === o.id}
                                style={{
                                  background: "var(--moss)",
                                  color: "#fff",
                                  border: "none",
                                  padding: "0.25rem 0.6rem",
                                  borderRadius: "4px",
                                  fontSize: "0.78rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                Duyệt
                              </button>
                              <button
                                type="button"
                                onClick={() => openRejectModal(o)}
                                disabled={actionBusyId === o.id}
                                style={{
                                  background: "rgba(168,72,50,0.1)",
                                  color: "var(--rust)",
                                  border: "1px solid rgba(168,72,50,0.3)",
                                  padding: "0.25rem 0.5rem",
                                  borderRadius: "4px",
                                  fontSize: "0.78rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                Từ chối
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{o.note || "-"}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* NỘI DUNG TAB 2: TÀI KHOẢN */}
        {activeTab === "accounts" && (
          <section className="panel">
            <h2 style={{ fontSize: "1.25rem", marginBottom: "1.2rem" }}>Danh sách Tài khoản ({accounts.length})</h2>
            {loading ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--muted)" }}>Đang tải danh sách tài khoản...</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "680px" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--line-gold)", textAlign: "left", fontSize: "0.82rem", color: "var(--gold-dark)", textTransform: "uppercase" }}>
                      <th style={{ padding: "0.6rem" }}>Id</th>
                      <th style={{ padding: "0.6rem" }}>Tên đăng nhập</th>
                      <th style={{ padding: "0.6rem" }}>Vai trò</th>
                      <th style={{ padding: "0.6rem" }}>Mã TK</th>
                      <th style={{ padding: "0.6rem", textAlign: "right" }}>Số dư</th>
                      <th style={{ padding: "0.6rem", textAlign: "right" }}>Số nhân vật</th>
                      <th style={{ padding: "0.6rem" }}>Ngày tạo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.map((acc) => (
                      <tr key={acc.id} style={{ borderBottom: "1px solid var(--line)" }}>
                        <td style={{ padding: "0.6rem", fontWeight: 600 }}>{acc.id}</td>
                        <td style={{ padding: "0.6rem", fontWeight: 700 }}>{acc.username}</td>
                        <td style={{ padding: "0.6rem" }}>
                          <span style={{ fontSize: "0.78rem", background: acc.role === "Admin" ? "rgba(212,163,71,0.2)" : "rgba(13,30,33,0.06)", color: acc.role === "Admin" ? "var(--gold-dark)" : "var(--ink)", padding: "0.15rem 0.5rem", borderRadius: "4px", fontWeight: 700 }}>
                            {acc.role}
                          </span>
                        </td>
                        <td style={{ padding: "0.6rem" }}>
                          <code style={{ fontFamily: "monospace", fontWeight: 700 }}>{acc.accountCode}</code>
                        </td>
                        <td style={{ padding: "0.6rem", textAlign: "right", color: "var(--moss)", fontWeight: 700 }}>{formatXu(acc.balance)}</td>
                        <td style={{ padding: "0.6rem", textAlign: "right", fontWeight: 600 }}>{acc.characterCount}</td>
                        <td style={{ padding: "0.6rem", fontSize: "0.82rem" }}>{formatDate(acc.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* NỘI DUNG TAB 3: NHÂN VẬT */}
        {activeTab === "characters" && (
          <section className="panel">
            <h2 style={{ fontSize: "1.25rem", marginBottom: "1.2rem" }}>Danh sách Toàn bộ Nhân vật ({characters.length})</h2>
            {loading ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--muted)" }}>Đang tải danh sách nhân vật...</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "720px" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--line-gold)", textAlign: "left", fontSize: "0.82rem", color: "var(--gold-dark)", textTransform: "uppercase" }}>
                      <th style={{ padding: "0.6rem" }}>Id</th>
                      <th style={{ padding: "0.6rem" }}>Tên nhân vật</th>
                      <th style={{ padding: "0.6rem" }}>Lớp</th>
                      <th style={{ padding: "0.6rem", textAlign: "right" }}>Cấp</th>
                      <th style={{ padding: "0.6rem", textAlign: "right" }}>HP</th>
                      <th style={{ padding: "0.6rem" }}>Chủ sở hữu</th>
                      <th style={{ padding: "0.6rem", textAlign: "center" }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {characters.map((c) => (
                      <tr key={c.id} style={{ borderBottom: "1px solid var(--line)" }}>
                        <td style={{ padding: "0.6rem", fontWeight: 600 }}>{c.id}</td>
                        <td style={{ padding: "0.6rem", fontWeight: 700 }}>{c.name}</td>
                        <td style={{ padding: "0.6rem" }}>
                          <span style={{ fontSize: "0.8rem", background: "rgba(13,30,33,0.06)", padding: "0.15rem 0.45rem", borderRadius: "4px" }}>
                            {c.className || c.classId}
                          </span>
                        </td>
                        <td style={{ padding: "0.6rem", textAlign: "right", fontWeight: 600 }}>{c.level}</td>
                        <td style={{ padding: "0.6rem", textAlign: "right", color: "var(--rust-light)", fontWeight: 600 }}>{c.hp}</td>
                        <td style={{ padding: "0.6rem" }}>
                          <strong>{c.ownerUsername}</strong>
                        </td>
                        <td style={{ padding: "0.6rem", textAlign: "center" }}>
                          <button
                            type="button"
                            onClick={() => openDeleteCharModal(c)}
                            disabled={actionBusyId === c.id}
                            style={{
                              background: "rgba(168,72,50,0.1)",
                              color: "var(--rust)",
                              border: "1px solid rgba(168,72,50,0.3)",
                              padding: "0.25rem 0.6rem",
                              borderRadius: "4px",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: "pointer",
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
        )}
      </div>

      {/* MODAL DUYỆT ĐƠN NẠP */}
      {approveTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-approve-title"
          onClick={(e) => { if (e.target === e.currentTarget && !actionBusyId) { setApproveTarget(null); setModalError(""); } }}
          style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(13,30,33,0.72)", backdropFilter: "blur(4px)", animation: "hero-fade-in 0.18s ease" }}
        >
          <div style={{ background: "var(--paper-card)", border: "1.5px solid var(--line-gold)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-gold), var(--shadow-lg)", width: "100%", maxWidth: "420px", padding: "2rem 2rem 1.6rem", animation: "alert-slide-in 0.22s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.2rem" }}>
              <div>
                <div style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--moss)", fontWeight: 700, marginBottom: "0.3rem" }}>Xác nhận duyệt đơn</div>
                <h2 id="modal-approve-title" style={{ margin: 0, fontSize: "1.2rem", fontFamily: "var(--font-display)", color: "var(--ink)" }}>#{approveTarget.id} – {approveTarget.packageName}</h2>
              </div>
              <button type="button" aria-label="Đóng" onClick={() => { setApproveTarget(null); setModalError(""); }} disabled={!!actionBusyId} style={{ background: "none", border: "none", cursor: actionBusyId ? "not-allowed" : "pointer", color: "var(--muted)", fontSize: "1.3rem", lineHeight: 1, padding: "0.2rem", opacity: actionBusyId ? 0.5 : 1 }}>✕</button>
            </div>
            <div style={{ background: "rgba(95,116,84,0.08)", border: "1px solid rgba(95,116,84,0.25)", borderRadius: "var(--radius-sm)", padding: "1rem 1.1rem", marginBottom: "1.2rem", fontSize: "0.9rem", lineHeight: 1.65 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                <span style={{ color: "var(--muted)" }}>Tài khoản</span>
                <strong>{approveTarget.username}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                <span style={{ color: "var(--muted)" }}>Nội dung CK</span>
                <code style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--gold-dark)" }}>{approveTarget.transferContent}</code>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                <span style={{ color: "var(--muted)" }}>Số tiền</span>
                <strong style={{ color: "var(--rust-light)" }}>{formatVnd(approveTarget.amount)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--muted)" }}>Xu sẽ cộng</span>
                <strong style={{ color: "var(--gold-dark)" }}>{formatXu(approveTarget.xuReceived)}</strong>
              </div>
            </div>
            {modalError && <p style={{ margin: "0 0 1rem", fontSize: "0.88rem", fontWeight: 600, color: "var(--rust)", background: "rgba(168,72,50,0.08)", padding: "0.6rem 0.8rem", borderRadius: "4px", border: "1px solid rgba(168,72,50,0.2)" }}>⚠ {modalError}</p>}
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => { setApproveTarget(null); setModalError(""); }} disabled={!!actionBusyId} style={{ background: "none", border: "1px solid var(--line-strong)", color: "var(--ink)", padding: "0.6rem 1.2rem", borderRadius: "var(--radius-sm)", cursor: actionBusyId ? "not-allowed" : "pointer", fontWeight: 600, fontSize: "0.92rem", opacity: actionBusyId ? 0.6 : 1 }}>Hủy</button>
              <button type="button" onClick={handleConfirmApprove} disabled={!!actionBusyId} style={{ background: "var(--moss)", color: "#fff", border: "none", padding: "0.6rem 1.4rem", borderRadius: "var(--radius-sm)", cursor: actionBusyId ? "not-allowed" : "pointer", fontWeight: 700, fontSize: "0.92rem", opacity: actionBusyId ? 0.6 : 1, minWidth: "120px" }}>
                {actionBusyId ? "Đang duyệt…" : "✓ Duyệt đơn"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TỪ CHỐI ĐƠN NẠP */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-reject-title"
          onClick={(e) => { if (e.target === e.currentTarget && !actionBusyId) { setRejectTarget(null); setRejectNote(""); setModalError(""); } }}
          style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(13,30,33,0.72)", backdropFilter: "blur(4px)", animation: "hero-fade-in 0.18s ease" }}
        >
          <div style={{ background: "var(--paper-card)", border: "1.5px solid rgba(168,72,50,0.4)", borderRadius: "var(--radius-md)", boxShadow: "0 8px 30px var(--rust-glow), var(--shadow-lg)", width: "100%", maxWidth: "400px", padding: "2rem 2rem 1.6rem", animation: "alert-slide-in 0.22s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.2rem" }}>
              <div>
                <div style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--rust)", fontWeight: 700, marginBottom: "0.3rem" }}>Từ chối đơn nạp</div>
                <h2 id="modal-reject-title" style={{ margin: 0, fontSize: "1.2rem", fontFamily: "var(--font-display)", color: "var(--ink)" }}>#{rejectTarget.id} – {rejectTarget.username}</h2>
              </div>
              <button type="button" aria-label="Đóng" onClick={() => { setRejectTarget(null); setRejectNote(""); setModalError(""); }} disabled={!!actionBusyId} style={{ background: "none", border: "none", cursor: actionBusyId ? "not-allowed" : "pointer", color: "var(--muted)", fontSize: "1.3rem", lineHeight: 1, padding: "0.2rem", opacity: actionBusyId ? 0.5 : 1 }}>✕</button>
            </div>
            <label style={{ display: "block", fontSize: "0.88rem", fontWeight: 600, color: "var(--ink)", marginBottom: "0.4rem" }}>
              Lý do từ chối <span style={{ color: "var(--rust)" }}>*</span>
            </label>
            <textarea
              value={rejectNote}
              onChange={(e) => { setRejectNote(e.target.value); setRejectNoteError(""); }}
              disabled={!!actionBusyId}
              placeholder="Nhập lý do từ chối đơn nạp…"
              rows={3}
              style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem 0.8rem", border: `1px solid ${rejectNoteError ? "var(--rust)" : "var(--line-strong)"}`, borderRadius: "var(--radius-sm)", background: "var(--paper)", color: "var(--ink)", fontFamily: "inherit", fontSize: "0.92rem", resize: "vertical", outline: "none", marginBottom: "0.3rem" }}
            />
            {rejectNoteError && <p style={{ margin: "0 0 0.8rem", fontSize: "0.82rem", color: "var(--rust)", fontWeight: 600 }}>⚠ {rejectNoteError}</p>}
            {modalError && <p style={{ margin: "0.5rem 0 0.8rem", fontSize: "0.88rem", fontWeight: 600, color: "var(--rust)", background: "rgba(168,72,50,0.08)", padding: "0.5rem 0.8rem", borderRadius: "4px", border: "1px solid rgba(168,72,50,0.2)" }}>⚠ {modalError}</p>}
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "1rem" }}>
              <button type="button" onClick={() => { setRejectTarget(null); setRejectNote(""); setModalError(""); }} disabled={!!actionBusyId} style={{ background: "none", border: "1px solid var(--line-strong)", color: "var(--ink)", padding: "0.6rem 1.2rem", borderRadius: "var(--radius-sm)", cursor: actionBusyId ? "not-allowed" : "pointer", fontWeight: 600, fontSize: "0.92rem", opacity: actionBusyId ? 0.6 : 1 }}>Hủy</button>
              <button type="button" onClick={handleConfirmReject} disabled={!!actionBusyId} className="button button-danger" style={{ minWidth: "120px", minHeight: "40px", padding: "0.6rem 1.2rem" }}>
                {actionBusyId ? "Đang xử lý…" : "Từ chối đơn"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÓA NHÂN VẬT */}
      {deleteCharTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-delete-char-title"
          onClick={(e) => { if (e.target === e.currentTarget && !actionBusyId) { setDeleteCharTarget(null); setModalError(""); } }}
          style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(13,30,33,0.72)", backdropFilter: "blur(4px)", animation: "hero-fade-in 0.18s ease" }}
        >
          <div style={{ background: "var(--paper-card)", border: "1.5px solid rgba(168,72,50,0.4)", borderRadius: "var(--radius-md)", boxShadow: "0 8px 30px var(--rust-glow), var(--shadow-lg)", width: "100%", maxWidth: "360px", padding: "2rem 2rem 1.6rem", animation: "alert-slide-in 0.22s ease" }}>
            <h2 id="modal-delete-char-title" style={{ margin: "0 0 0.5rem", fontSize: "1.2rem", fontFamily: "var(--font-display)", color: "var(--ink)" }}>Xóa nhân vật?</h2>
            <p style={{ margin: "0 0 0.5rem", fontSize: "0.95rem", color: "var(--ink)" }}>
              <strong>{deleteCharTarget.name}</strong> ({deleteCharTarget.className || deleteCharTarget.classId})
            </p>
            <p style={{ margin: "0 0 1.4rem", fontSize: "0.88rem", color: "var(--muted)" }}>
              Chủ sở hữu: <strong>{deleteCharTarget.ownerUsername}</strong>. Thao tác này không thể khôi phục.
            </p>
            {modalError && <p style={{ margin: "0 0 1rem", fontSize: "0.88rem", fontWeight: 600, color: "var(--rust)", background: "rgba(168,72,50,0.08)", padding: "0.6rem 0.8rem", borderRadius: "4px", border: "1px solid rgba(168,72,50,0.2)" }}>⚠ {modalError}</p>}
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => { setDeleteCharTarget(null); setModalError(""); }} disabled={!!actionBusyId} style={{ background: "none", border: "1px solid var(--line-strong)", color: "var(--ink)", padding: "0.6rem 1.2rem", borderRadius: "var(--radius-sm)", cursor: actionBusyId ? "not-allowed" : "pointer", fontWeight: 600, fontSize: "0.92rem", opacity: actionBusyId ? 0.6 : 1 }}>Giữ lại</button>
              <button type="button" onClick={handleConfirmDeleteChar} disabled={!!actionBusyId} className="button button-danger" style={{ minWidth: "120px", minHeight: "40px", padding: "0.6rem 1.2rem" }}>
                {actionBusyId ? "Đang xóa…" : "Xóa nhân vật"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
