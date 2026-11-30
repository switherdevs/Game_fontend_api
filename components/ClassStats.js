"use client";

import { useEffect, useState } from "react";
import { callApi } from "@/lib/api";

const CLASS_DESCRIPTIONS = {
  Warrior: {
    symbol: "ᛉ",
    desc: "Đứng vững nơi tiền tuyến, sở hữu thể lực bền bỉ và khả năng phòng thủ vô song.",
    badge: "Chiến Binh Tiên Phong",
  },
  Mage: {
    symbol: "✳",
    desc: "Học giả ma pháp cổ xưa, thi triển đòn đánh diện rộng với uy lực tấn công bộc phá.",
    badge: "Pháp Sư Huyền Bí",
  },
  Archer: {
    symbol: "⌁",
    desc: "Bách phát bách trúng giữa màn sương, chuẩn xác từ cự ly xa và cơ động nhanh nhẹn.",
    badge: "Cung Thủ Tầm Xa",
  },
};

export default function ClassStats() {
  const [classes, setClasses] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, error, ready
  const [errorText, setErrorText] = useState("");

  async function fetchClasses() {
    setStatus("loading");
    setErrorText("");
    try {
      const data = await callApi("/api/classes");
      if (Array.isArray(data)) {
        setClasses(data);
        setStatus("ready");
      } else {
        throw new Error("Dữ liệu lớp nhân vật không hợp lệ");
      }
    } catch {
      setStatus("error");
      setErrorText("Chưa tải được bảng chỉ số lớp nhân vật, hãy thử lại sau.");
    }
  }

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const data = await callApi("/api/classes");
        if (!ignore) {
          if (Array.isArray(data)) {
            setClasses(data);
            setStatus("ready");
          } else {
            setStatus("error");
            setErrorText("Dữ liệu lớp nhân vật không hợp lệ");
          }
        }
      } catch {
        if (!ignore) {
          setStatus("error");
          setErrorText("Chưa tải được bảng chỉ số lớp nhân vật, hãy thử lại sau.");
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section className="section" id="lop">
      <div className="shell">
        <div className="section-heading">
          <span className="kicker">Chọn cách bạn bước vào huyền thoại</span>
          <h2>Ba lớp nhân vật, ba vận mệnh</h2>
          <p>Chỉ số cơ bản và tiềm năng tăng trưởng được đồng bộ trực tiếp từ hệ thống Game API.</p>
        </div>

        {status === "loading" && (
          <div className="panel" style={{ textAlign: "center", padding: "2.5rem 1rem" }}>
            <p style={{ color: "var(--muted)", margin: 0 }}>Đang tải thông tin lớp nhân vật từ máy chủ...</p>
          </div>
        )}

        {status === "error" && (
          <div className="panel panel-error" style={{ textAlign: "center", padding: "2rem 1rem" }}>
            <p style={{ color: "var(--rust)", fontWeight: 600, marginBottom: "1rem" }}>{errorText}</p>
            <button type="button" className="button button-secondary" onClick={fetchClasses}>
              Thử lại
            </button>
          </div>
        )}

        {status === "ready" && (
          <div className="classes">
            {classes.map((cls) => {
              const meta = CLASS_DESCRIPTIONS[cls.name] || {
                symbol: "✦",
                desc: "Hành giả trên con đường rèn luyện võ nghệ và ma thuật.",
                badge: "Hiệp Khách",
              };

              return (
                <article className="class-card" key={cls.id || cls.name}>
                  <div className="class-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                    <span className="class-symbol" aria-hidden="true">{meta.symbol}</span>
                    <span className="badge" style={{ fontSize: "0.75rem", background: "rgba(212, 163, 71, 0.15)", color: "var(--gold-dark)", padding: "0.2rem 0.6rem", borderRadius: "4px", fontWeight: 600 }}>
                      {meta.badge}
                    </span>
                  </div>
                  <h3>{cls.name}</h3>
                  <p style={{ minHeight: "3.2rem" }}>{meta.desc}</p>

                  <div className="class-stats-grid" style={{ marginTop: "1.2rem", paddingTop: "1rem", borderTop: "1px solid var(--line)" }}>
                    <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--gold-dark)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.4rem" }}>
                      Chỉ số Khởi điểm (Cấp 1)
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", textAlign: "center", marginBottom: "0.8rem" }}>
                      <div style={{ background: "rgba(13,30,33,0.04)", padding: "0.4rem 0.2rem", borderRadius: "4px" }}>
                        <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>Máu (HP)</div>
                        <strong style={{ fontSize: "1.05rem", color: "var(--ink)" }}>{cls.baseHp}</strong>
                      </div>
                      <div style={{ background: "rgba(13,30,33,0.04)", padding: "0.4rem 0.2rem", borderRadius: "4px" }}>
                        <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>Công</div>
                        <strong style={{ fontSize: "1.05rem", color: "var(--ink)" }}>{cls.baseAttack}</strong>
                      </div>
                      <div style={{ background: "rgba(13,30,33,0.04)", padding: "0.4rem 0.2rem", borderRadius: "4px" }}>
                        <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>Thủ</div>
                        <strong style={{ fontSize: "1.05rem", color: "var(--ink)" }}>{cls.baseDefense}</strong>
                      </div>
                    </div>

                    <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--moss)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.4rem" }}>
                      Tăng mỗi cấp
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", textAlign: "center" }}>
                      <div style={{ background: "rgba(95,116,84,0.08)", padding: "0.3rem 0.2rem", borderRadius: "4px" }}>
                        <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--moss)" }}>+{cls.hpPerLevel} HP</span>
                      </div>
                      <div style={{ background: "rgba(95,116,84,0.08)", padding: "0.3rem 0.2rem", borderRadius: "4px" }}>
                        <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--moss)" }}>+{cls.attackPerLevel} Công</span>
                      </div>
                      <div style={{ background: "rgba(95,116,84,0.08)", padding: "0.3rem 0.2rem", borderRadius: "4px" }}>
                        <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--moss)" }}>+{cls.defensePerLevel} Thủ</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
