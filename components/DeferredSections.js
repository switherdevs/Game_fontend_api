"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// Below-the-fold, data-driven sections are split into their own chunks and
// mounted only when the viewport approaches them.
const ClassStats = dynamic(() => import("./ClassStats"), {
  loading: () => <SectionPlaceholder label="Đang tải thông tin lớp nhân vật..." />,
});
const PackageTable = dynamic(() => import("./PackageTable"), {
  loading: () => <SectionPlaceholder label="Đang tải bảng giá..." />,
});

function SectionPlaceholder({ label }) {
  return (
    <section className="section">
      <div className="shell">
        <div className="panel" style={{ textAlign: "center", padding: "2.5rem 1rem" }}>
          <p style={{ color: "var(--muted)", margin: 0 }}>{label}</p>
        </div>
      </div>
    </section>
  );
}

export default function DeferredSections() {
  const anchorRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setVisible(true));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={anchorRef}>
      {visible ? (
        <>
          <ClassStats />
          <PackageTable />
        </>
      ) : (
        <SectionPlaceholder label="Cuộn xuống để xem lớp nhân vật và bảng giá" />
      )}
    </div>
  );
}
