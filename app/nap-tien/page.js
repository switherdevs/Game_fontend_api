"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, logout } from "@/lib/api";
import { BANK_DEMO } from "@/lib/bank-demo";
import { formatDate, formatVnd, formatXu } from "@/lib/format";

export default function TopupPage() {
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [packages, setPackages] = useState([]);
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, error, ready
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [copiedTransfer, setCopiedTransfer] = useState(false);
  const [confirmPackage, setConfirmPackage] = useState(null);
  const [confirmError, setConfirmError] = useState("");
  const [cancelConfirmOrderId, setCancelConfirmOrderId] = useState(null);

  const requireLogin = useCallback(async () => {
    await logout();
    router.replace("/dang-nhap");
  }, [router]);

  const loadData = useCallback(async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const [profileRes, pkgsRes, ordersRes] = await Promise.all([
        callApi("/api/accounts/me"),
        callApi("/api/topup-packages"),
        callApi("/api/topups"),
      ]);
      setProfile(profileRes);
      setPackages(pkgsRes || []);
      setOrders(ordersRes || []);
      setStatus("ready");
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      setErrorMessage(err.message || "Không thể tải dữ liệu nạp tiền.");
      setStatus("error");
    }
  }, [requireLogin]);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const [profileRes, pkgsRes, ordersRes] = await Promise.all([
          callApi("/api/accounts/me"),
          callApi("/api/topup-packages"),
          callApi("/api/topups"),
        ]);
        if (!ignore) {
          setProfile(profileRes);
          setPackages(pkgsRes || []);
          setOrders(ordersRes || []);
          setStatus("ready");
        }
      } catch (err) {
        if (err.status === 401) {
          requireLogin();
          return;
        }
        if (!ignore) {
          setErrorMessage(err.message || "Không thể tải dữ liệu nạp tiền.");
          setStatus("error");
        }
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [requireLogin]);

  // Check if there is an active Pending order
  const pendingOrder = orders.find((o) => o.status === "Pending");

  // Close modals on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape" && !busy) {
        if (confirmPackage) {
          setConfirmPackage(null);
          setConfirmError("");
        }
        if (cancelConfirmOrderId) {
          setCancelConfirmOrderId(null);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmPackage, cancelConfirmOrderId, busy]);

  // Open in-page top-up confirmation modal
  function openConfirmModal(pkg) {
    if (pendingOrder) return;
    setConfirmError("");
    setConfirmPackage(pkg);
  }

  // Execute top-up order creation
  async function handleConfirmCreateOrder() {
    if (!confirmPackage || pendingOrder || busy) return;

    setBusy(true);
    setConfirmError("");
    try {
      await callApi("/api/topups", "POST", { packageId: confirmPackage.id });
      setConfirmPackage(null);
      // Refresh topups and profile
      await loadData();
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      setConfirmError(err.message || "Không thể tạo đơn nạp.");
    } finally {
      setBusy(false);
    }
  }

  // Open in-page cancel confirmation modal
  function openCancelModal(orderId) {
    if (busy) return;
    setCancelConfirmOrderId(orderId);
  }

  // Execute order cancellation
  async function handleConfirmCancelOrder() {
    if (!cancelConfirmOrderId || busy) return;

    setBusy(true);
    setErrorMessage("");
    try {
      await callApi(`/api/topups/${cancelConfirmOrderId}/cancel`, "PUT");
      setCancelConfirmOrderId(null);
      await loadData();
    } catch (err) {
      if (err.status === 401) {
        requireLogin();
        return;
      }
      setErrorMessage(err.message || "Không thể hủy đơn nạp.");
    } finally {
      setBusy(false);
    }
  }

  // Copy transfer content
  async function copyTransferContent(text) {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedTransfer(true);
        setTimeout(() => setCopiedTransfer(false), 2000);
      }
    } catch {
      // Fallback
    }
  }

  const renderStatusBadge = (orderStatus) => {
    switch (orderStatus) {
      case "Pending":
        return (
          <span style={{ background: "rgba(212, 163, 71, 0.2)", color: "var(--gold-dark)", padding: "0.25rem 0.6rem", borderRadius: "4px", fontWeight: 700, fontSize: "0.82rem" }}>
            Chờ duyệt
          </span>
        );
      case "Approved":
        return (
          <span style={{ background: "rgba(95, 116, 84, 0.2)", color: "var(--moss)", padding: "0.25rem 0.6rem", borderRadius: "4px", fontWeight: 700, fontSize: "0.82rem" }}>
            Đã duyệt
          </span>
        );
      case "Rejected":
        return (
          <span style={{ background: "rgba(168, 72, 50, 0.2)", color: "var(--rust)", padding: "0.25rem 0.6rem", borderRadius: "4px", fontWeight: 700, fontSize: "0.82rem" }}>
            Từ chối
          </span>
        );
      case "Cancelled":
        return (
          <span style={{ background: "rgba(13, 30, 33, 0.1)", color: "var(--muted)", padding: "0.25rem 0.6rem", borderRadius: "4px", fontWeight: 700, fontSize: "0.82rem" }}>
            Đã hủy
          </span>
        );
      default:
        return <span>{orderStatus}</span>;
    }
  };

  return (
    <main className="page-main">
      <div className="shell">
        {/* ĐẦU TRANG: Số dư + Mã tài khoản + Nút làm mới */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem", marginBottom: "2rem" }}>
          <div>
            <span className="kicker">Hệ thống nạp tiền</span>
            <h1 className="page-title" style={{ margin: "0.2rem 0" }}>Nạp Xu Sương Lĩnh</h1>
          </div>
          <button
            type="button"
            className="button button-secondary"
            onClick={loadData}
            disabled={busy || status === "loading"}
          >
            Làm mới
          </button>
        </div>

        {status === "loading" && (
          <div className="panel" style={{ textAlign: "center", padding: "3rem 1rem" }}>
            <p style={{ color: "var(--muted)", margin: 0 }}>Đang tải thông tin nạp tiền...</p>
          </div>
        )}

        {status === "error" && (
          <div className="panel panel-error" style={{ textAlign: "center", padding: "2rem 1rem", marginBottom: "2rem" }}>
            <p style={{ color: "var(--rust)", fontWeight: 600, marginBottom: "1rem" }}>{errorMessage}</p>
            <button type="button" className="button button-secondary" onClick={loadData}>
              Thử lại
            </button>
          </div>
        )}

        {status === "ready" && profile && (
          <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
            {/* THẺ TỔNG QUAN TÀI KHOẢN */}
            <section className="panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1.5rem" }}>
                <div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", textTransform: "uppercase" }}>Tài khoản của bạn</div>
                  <strong style={{ fontSize: "1.2rem", color: "var(--ink)" }}>{profile.username}</strong>
                </div>
                <div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", textTransform: "uppercase" }}>Mã tài khoản</div>
                  <code style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--gold-dark)", fontFamily: "monospace" }}>
                    {profile.accountCode}
                  </code>
                </div>
                <div>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", textTransform: "uppercase" }}>Số dư khả dụng</div>
                  <strong style={{ fontSize: "1.4rem", color: "var(--moss)", fontFamily: "var(--font-display)" }}>
                    {formatXu(profile.balance)}
                  </strong>
                </div>
              </div>
            </section>

            {/* HƯỚNG DẪN CHUYỂN KHOẢN (KHI CÓ ĐƠN PENDING) */}
            {pendingOrder && (
              <section
                className="panel"
                style={{
                  border: "2px solid var(--gold)",
                  background: "var(--paper-light)",
                  position: "relative",
                  boxShadow: "var(--shadow-gold)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
                    <h2 style={{ fontSize: "1.3rem", margin: 0, color: "var(--ink)" }}>
                      Hướng dẫn chuyển khoản
                    </h2>
                    <span style={{ background: "var(--rust)", color: "#fff", fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "4px" }}>
                      DEMO – Không chuyển tiền thật
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCancelModal(pendingOrder.id)}
                    disabled={busy}
                    style={{
                      background: "rgba(168, 72, 50, 0.1)",
                      color: "var(--rust)",
                      border: "1px solid rgba(168, 72, 50, 0.3)",
                      padding: "0.35rem 0.8rem",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontWeight: 600,
                      fontSize: "0.85rem",
                    }}
                  >
                    Hủy đơn này
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.2rem", background: "rgba(13,30,33,0.03)", padding: "1.2rem", borderRadius: "6px" }}>
                  <div>
                    <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Ngân hàng</div>
                    <strong style={{ fontSize: "1.05rem", color: "var(--ink)" }}>{BANK_DEMO.bankName}</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Số tài khoản</div>
                    <strong style={{ fontSize: "1.1rem", fontFamily: "monospace", color: "var(--ink)" }}>{BANK_DEMO.accountNumber}</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Chủ tài khoản</div>
                    <strong style={{ fontSize: "1.05rem", color: "var(--ink)" }}>{BANK_DEMO.accountHolder}</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Số tiền thanh toán</div>
                    <strong style={{ fontSize: "1.2rem", color: "var(--rust-light)", fontWeight: 800 }}>
                      {formatVnd(pendingOrder.amount)}
                    </strong>
                  </div>
                </div>

                <div style={{ marginBottom: "1rem" }}>
                  <div style={{ fontSize: "0.85rem", color: "var(--muted)", marginBottom: "0.3rem" }}>Nội dung chuyển khoản (bắt buộc chính xác):</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.8rem", flexWrap: "wrap" }}>
                    <code style={{ fontSize: "1.4rem", fontWeight: 800, fontFamily: "monospace", color: "var(--gold-dark)", background: "rgba(212, 163, 71, 0.15)", padding: "0.3rem 0.8rem", borderRadius: "4px", letterSpacing: "0.08em" }}>
                      {pendingOrder.transferContent}
                    </code>
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => copyTransferContent(pendingOrder.transferContent)}
                      style={{ padding: "0.35rem 0.8rem", fontSize: "0.85rem" }}
                    >
                      {copiedTransfer ? "Đã chép" : "Sao chép"}
                    </button>
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--muted)", fontStyle: "italic" }}>
                  Sau khi admin xác nhận, Xu sẽ được cộng vào tài khoản của bạn.
                </p>
              </section>
            )}

            {/* CHỌN GÓI NẠP */}
            <section className="panel">
              <h2 style={{ fontSize: "1.3rem", marginBottom: "0.6rem" }}>Chọn gói nạp Xu</h2>

              {errorMessage && (
                <p className="message message-error" style={{ marginBottom: "1.2rem" }}>
                  <span>⚠</span> {errorMessage}
                </p>
              )}

              {pendingOrder && (
                <div style={{ background: "rgba(212, 163, 71, 0.15)", border: "1px solid var(--gold)", color: "var(--gold-dark)", padding: "0.8rem 1rem", borderRadius: "6px", marginBottom: "1.2rem", fontSize: "0.9rem", fontWeight: 600 }}>
                  Bạn đang có một đơn nạp đang Chờ duyệt. Vui lòng hoàn tất hoặc hủy đơn trước khi chọn gói mới.
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.2rem" }}>
                {packages.map((pkg) => (
                  <article
                    key={pkg.id}
                    style={{
                      background: "var(--paper)",
                      border: "1px solid var(--line)",
                      borderRadius: "var(--radius-md)",
                      padding: "1.4rem",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      opacity: pendingOrder ? 0.6 : 1,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                        <h3 style={{ fontSize: "1.15rem", margin: 0 }}>{pkg.name}</h3>
                        {pkg.bonusXu > 0 && (
                          <span style={{ background: "var(--rust)", color: "#fff", fontSize: "0.72rem", fontWeight: 700, padding: "0.15rem 0.4rem", borderRadius: "4px" }}>
                            +{pkg.bonusXu} Xu
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--gold-dark)", fontFamily: "var(--font-display)", marginBottom: "0.8rem" }}>
                        {formatVnd(pkg.price)}
                      </div>
                      <div style={{ fontSize: "0.9rem", color: "var(--muted)", marginBottom: "1rem" }}>
                        Nhận: <strong>{pkg.xu} Xu</strong> {pkg.bonusXu > 0 && `(+${pkg.bonusXu} thưởng)`}
                        <div style={{ fontWeight: 700, color: "var(--ink)", marginTop: "0.2rem" }}>
                          Tổng: {formatXu(pkg.totalXu)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="button"
                      onClick={() => openConfirmModal(pkg)}
                      disabled={Boolean(pendingOrder) || busy}
                      style={{ width: "100%", fontSize: "0.9rem", padding: "0.6rem" }}
                    >
                      {pendingOrder ? "Đang chờ duyệt" : "Chọn gói này"}
                    </button>
                  </article>
                ))}
              </div>
            </section>

            {/* LỊCH SỬ ĐƠN NẠP */}
            <section className="panel">
              <h2 style={{ fontSize: "1.3rem", marginBottom: "1rem" }}>
                Lịch sử nạp tiền ({orders.length})
              </h2>

              {orders.length === 0 ? (
                <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "var(--muted)" }}>
                  <p>Bạn chưa có giao dịch nạp tiền nào trong hệ thống.</p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "640px" }}>
                    <thead>
                      <tr style={{ borderBottom: "2px solid var(--line-gold)", textAlign: "left", fontSize: "0.85rem", color: "var(--gold-dark)", textTransform: "uppercase" }}>
                        <th style={{ padding: "0.6rem 0.8rem" }}>Mã đơn</th>
                        <th style={{ padding: "0.6rem 0.8rem" }}>Gói</th>
                        <th style={{ padding: "0.6rem 0.8rem", textAlign: "right" }}>Số tiền</th>
                        <th style={{ padding: "0.6rem 0.8rem", textAlign: "right" }}>Xu nhận</th>
                        <th style={{ padding: "0.6rem 0.8rem", textAlign: "center" }}>Trạng thái</th>
                        <th style={{ padding: "0.6rem 0.8rem" }}>Thời gian tạo</th>
                        <th style={{ padding: "0.6rem 0.8rem" }}>Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id} style={{ borderBottom: "1px solid var(--line)" }}>
                          <td style={{ padding: "0.8rem", fontWeight: 700 }}>#{order.id}</td>
                          <td style={{ padding: "0.8rem" }}>{order.packageName}</td>
                          <td style={{ padding: "0.8rem", textAlign: "right", fontWeight: 600 }}>{formatVnd(order.amount)}</td>
                          <td style={{ padding: "0.8rem", textAlign: "right", color: "var(--gold-dark)", fontWeight: 700 }}>{formatXu(order.xuReceived)}</td>
                          <td style={{ padding: "0.8rem", textAlign: "center" }}>
                            {renderStatusBadge(order.status)}
                          </td>
                          <td style={{ padding: "0.8rem", fontSize: "0.88rem" }}>{formatDate(order.createdAt)}</td>
                          <td style={{ padding: "0.8rem", fontSize: "0.88rem", color: "var(--muted)" }}>
                            {order.note || "-"}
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

      {/* MODAL XÁC NHẬN NẠP TIỀN */}
      {confirmPackage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-topup-title"
          onClick={(e) => { if (e.target === e.currentTarget && !busy) { setConfirmPackage(null); setConfirmError(""); } }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            background: "rgba(13, 30, 33, 0.72)",
            backdropFilter: "blur(4px)",
            animation: "hero-fade-in 0.18s ease",
          }}
        >
          <div
            style={{
              background: "var(--paper-card)",
              border: "1.5px solid var(--line-gold)",
              borderRadius: "var(--radius-md)",
              boxShadow: "var(--shadow-gold), var(--shadow-lg)",
              width: "100%",
              maxWidth: "400px",
              padding: "2rem 2rem 1.6rem",
              animation: "alert-slide-in 0.22s ease",
            }}
          >
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.4rem" }}>
              <div>
                <div style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold-dark)", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Xác nhận nạp tiền
                </div>
                <h2 id="modal-topup-title" style={{ margin: 0, fontSize: "1.3rem", fontFamily: "var(--font-display)", color: "var(--ink)" }}>
                  {confirmPackage.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => { setConfirmPackage(null); setConfirmError(""); }}
                disabled={busy}
                style={{ background: "none", border: "none", cursor: busy ? "not-allowed" : "pointer", color: "var(--muted)", fontSize: "1.3rem", lineHeight: 1, padding: "0.2rem", borderRadius: "4px", opacity: busy ? 0.5 : 1 }}
              >
                ✕
              </button>
            </div>

            {/* Package summary */}
            <div
              style={{
                background: "linear-gradient(135deg, rgba(212,163,71,0.12) 0%, rgba(212,163,71,0.05) 100%)",
                border: "1px solid var(--line-gold)",
                borderRadius: "var(--radius-sm)",
                padding: "1rem 1.1rem",
                marginBottom: "1.2rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                <span style={{ fontSize: "0.88rem", color: "var(--muted)" }}>Số tiền thanh toán</span>
                <span style={{ fontSize: "1.35rem", fontWeight: 800, fontFamily: "var(--font-display)", color: "var(--gold-dark)" }}>
                  {formatVnd(confirmPackage.price)}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: confirmPackage.bonusXu > 0 ? "0.4rem" : 0 }}>
                <span style={{ fontSize: "0.88rem", color: "var(--muted)" }}>Xu nhận được</span>
                <span style={{ fontSize: "0.98rem", fontWeight: 700, color: "var(--ink)" }}>{confirmPackage.xu} Xu</span>
              </div>
              {confirmPackage.bonusXu > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                  <span style={{ fontSize: "0.88rem", color: "var(--muted)" }}>Thưởng thêm</span>
                  <span style={{ fontSize: "0.98rem", fontWeight: 700, color: "var(--rust)" }}>+{confirmPackage.bonusXu} Xu</span>
                </div>
              )}
              <div style={{ borderTop: "1px dashed var(--line-gold)", paddingTop: "0.5rem", marginTop: "0.5rem", display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--ink)" }}>Tổng Xu</span>
                <span style={{ fontWeight: 800, color: "var(--gold-dark)" }}>{formatXu(confirmPackage.totalXu)}</span>
              </div>
            </div>

            <p style={{ margin: "0 0 1.4rem", fontSize: "0.88rem", color: "var(--muted)", lineHeight: 1.55 }}>
              Sau khi xác nhận, hệ thống sẽ tạo đơn nạp và hiển thị hướng dẫn chuyển khoản. Admin duyệt đơn trong vòng 24 giờ.
            </p>

            {confirmError && (
              <p style={{ margin: "0 0 1rem", fontSize: "0.88rem", fontWeight: 600, color: "var(--rust)", background: "rgba(168,72,50,0.08)", padding: "0.6rem 0.8rem", borderRadius: "4px", border: "1px solid rgba(168,72,50,0.2)" }}>
                ⚠ {confirmError}
              </p>
            )}

            {/* Actions */}
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => { setConfirmPackage(null); setConfirmError(""); }}
                disabled={busy}
                style={{
                  background: "none",
                  border: "1px solid var(--line-strong)",
                  color: "var(--ink)",
                  padding: "0.6rem 1.2rem",
                  borderRadius: "var(--radius-sm)",
                  cursor: busy ? "not-allowed" : "pointer",
                  fontWeight: 600,
                  fontSize: "0.92rem",
                  opacity: busy ? 0.6 : 1,
                  transition: "all 0.18s ease",
                }}
              >
                Hủy
              </button>
              <button
                type="button"
                className="button"
                onClick={handleConfirmCreateOrder}
                disabled={busy}
                style={{ minWidth: "140px" }}
              >
                {busy ? "Đang xử lý…" : "Xác nhận nạp tiền"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN HỦY ĐƠN */}
      {cancelConfirmOrderId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-cancel-title"
          onClick={(e) => { if (e.target === e.currentTarget && !busy) setCancelConfirmOrderId(null); }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            background: "rgba(13, 30, 33, 0.72)",
            backdropFilter: "blur(4px)",
            animation: "hero-fade-in 0.18s ease",
          }}
        >
          <div
            style={{
              background: "var(--paper-card)",
              border: "1.5px solid rgba(168, 72, 50, 0.4)",
              borderRadius: "var(--radius-md)",
              boxShadow: "0 8px 30px var(--rust-glow), var(--shadow-lg)",
              width: "100%",
              maxWidth: "360px",
              padding: "2rem 2rem 1.6rem",
              animation: "alert-slide-in 0.22s ease",
            }}
          >
            <h2 id="modal-cancel-title" style={{ margin: "0 0 0.7rem", fontSize: "1.2rem", fontFamily: "var(--font-display)", color: "var(--ink)" }}>
              Hủy đơn nạp?
            </h2>
            <p style={{ margin: "0 0 1.4rem", fontSize: "0.9rem", color: "var(--muted)", lineHeight: 1.55 }}>
              Đơn nạp sẽ bị hủy vĩnh viễn. Bạn có thể tạo đơn mới sau khi hủy.
            </p>
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setCancelConfirmOrderId(null)}
                disabled={busy}
                style={{
                  background: "none",
                  border: "1px solid var(--line-strong)",
                  color: "var(--ink)",
                  padding: "0.6rem 1.2rem",
                  borderRadius: "var(--radius-sm)",
                  cursor: busy ? "not-allowed" : "pointer",
                  fontWeight: 600,
                  fontSize: "0.92rem",
                  opacity: busy ? 0.6 : 1,
                }}
              >
                Giữ đơn
              </button>
              <button
                type="button"
                className="button button-danger"
                onClick={handleConfirmCancelOrder}
                disabled={busy}
                style={{ minWidth: "120px", minHeight: "42px", padding: "0.6rem 1.2rem" }}
              >
                {busy ? "Đang hủy…" : "Xác nhận hủy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
