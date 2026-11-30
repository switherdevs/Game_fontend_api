"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { callApi } from "@/lib/api";
import { formatVnd, formatXu } from "@/lib/format";

export default function PackageTable() {
  const [packages, setPackages] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, error, ready
  const [errorText, setErrorText] = useState("");

  async function fetchPackages() {
    setStatus("loading");
    setErrorText("");
    try {
      const data = await callApi("/api/topup-packages");
      if (Array.isArray(data)) {
        setPackages(data);
        setStatus("ready");
      } else {
        throw new Error("Dữ liệu gói nạp không hợp lệ");
      }
    } catch {
      setStatus("error");
      setErrorText("Chưa tải được bảng giá, hãy thử lại sau.");
    }
  }

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const data = await callApi("/api/topup-packages");
        if (!ignore) {
          if (Array.isArray(data)) {
            setPackages(data);
            setStatus("ready");
          } else {
            setStatus("error");
            setErrorText("Dữ liệu gói nạp không hợp lệ");
          }
        }
      } catch {
        if (!ignore) {
          setStatus("error");
          setErrorText("Chưa tải được bảng giá, hãy thử lại sau.");
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section className="section world-section" id="goi-nap">
      <div className="shell">
        <div className="section-heading">
          <span className="kicker">Tiếp sức hành trình</span>
          <h2>Bảng giá gói nạp Xu</h2>
          <p>Nạp Xu để trang bị vật phẩm, mở rộng tiềm năng và chinh phục những thử thách khắc nghiệt nhất.</p>
        </div>

        {status === "loading" && (
          <div className="panel" style={{ textAlign: "center", padding: "2.5rem 1rem" }}>
            <p style={{ color: "var(--muted)", margin: 0 }}>Đang tải bảng giá từ máy chủ...</p>
          </div>
        )}

        {status === "error" && (
          <div className="panel panel-error" style={{ textAlign: "center", padding: "2rem 1rem" }}>
            <p style={{ color: "var(--rust)", fontWeight: 600, marginBottom: "1rem" }}>{errorText}</p>
            <button type="button" className="button button-secondary" onClick={fetchPackages}>
              Thử lại
            </button>
          </div>
        )}

        {status === "ready" && (
          <div className="packages-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem" }}>
            {packages.map((pkg) => (
              <article
                key={pkg.id}
                className="package-card"
                style={{
                  background: "var(--paper-card)",
                  border: "1px solid var(--line)",
                  borderRadius: "var(--radius-md)",
                  padding: "1.8rem 1.4rem",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxShadow: "var(--shadow-sm)",
                  position: "relative",
                  transition: "transform 0.2s ease, box-shadow 0.2s ease",
                }}
              >
                {pkg.bonusXu > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "1rem",
                      right: "1rem",
                      background: "var(--rust)",
                      color: "#fff",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      padding: "0.25rem 0.5rem",
                      borderRadius: "4px",
                      letterSpacing: "0.03em",
                    }}
                  >
                    +{pkg.bonusXu} Thưởng
                  </span>
                )}
                <div>
                  <h3 style={{ fontSize: "1.25rem", margin: "0 0 0.5rem 0", color: "var(--ink)" }}>{pkg.name}</h3>
                  <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--gold-dark)", fontFamily: "var(--font-display)", marginBottom: "1rem" }}>
                    {formatVnd(pkg.price)}
                  </div>

                  <div style={{ background: "rgba(13,30,33,0.03)", borderRadius: "var(--radius-sm)", padding: "0.8rem", marginBottom: "1.5rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", color: "var(--muted)", marginBottom: "0.3rem" }}>
                      <span>Xu nhận:</span>
                      <strong style={{ color: "var(--ink)" }}>{pkg.xu} Xu</strong>
                    </div>
                    {pkg.bonusXu > 0 && (
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", color: "var(--rust)", marginBottom: "0.3rem" }}>
                        <span>Thưởng thêm:</span>
                        <strong>+{pkg.bonusXu} Xu</strong>
                      </div>
                    )}
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.05rem", fontWeight: 700, color: "var(--ink)", borderTop: "1px dashed var(--line)", paddingTop: "0.4rem", marginTop: "0.4rem" }}>
                      <span>Tổng Xu:</span>
                      <span style={{ color: "var(--gold-dark)" }}>{formatXu(pkg.totalXu)}</span>
                    </div>
                  </div>
                </div>

                <Link
                  href="/nap-tien"
                  className="button"
                  style={{ width: "100%", textAlign: "center", display: "inline-block" }}
                >
                  Nạp ngay
                </Link>
              </article>
            ))}
          </div>
        )}

        <p style={{ textAlign: "center", fontSize: "0.86rem", color: "var(--muted)", marginTop: "2rem", fontStyle: "italic" }}>
          Bản demo phục vụ học tập – không thu tiền thật.
        </p>
      </div>
    </section>
  );
}
