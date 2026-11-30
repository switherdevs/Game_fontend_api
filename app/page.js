import Link from "next/link";
import ClassStats from "@/components/ClassStats";
import PackageTable from "@/components/PackageTable";

function MapArt() {
  return (
    <svg className="hero-art" viewBox="0 0 1600 900" role="img" aria-label="Bản đồ minh họa vùng núi và dòng sông Sương Lĩnh" preserveAspectRatio="xMidYMid slice">
      <defs><radialGradient id="dusk"><stop stopColor="#66765a" stopOpacity=".4"/><stop offset="1" stopColor="#10272b"/></radialGradient></defs>
      <rect width="1600" height="900" fill="url(#dusk)" />
      <g fill="none" stroke="#d6a84f" strokeOpacity=".42" strokeWidth="2">
        <path d="M720 900C650 720 900 650 730 520S690 280 900 0"/><path d="M770 900C700 720 950 650 780 520S740 280 950 0"/>
        <path d="M0 240Q300 160 560 260T1100 230T1600 180M0 300Q300 220 560 320T1100 290T1600 240"/>
        <path d="M200 900Q300 600 480 450T550 0M260 900Q360 600 540 450T610 0"/>
        <circle cx="1040" cy="420" r="120"/><circle cx="1040" cy="420" r="145"/>
      </g>
      <g fill="#d6a84f"><circle cx="1040" cy="420" r="7"/><circle cx="520" cy="310" r="5"/><circle cx="1270" cy="650" r="5"/></g>
      <g fill="#f3edda" opacity=".72" fontFamily="Georgia,serif" fontStyle="italic" fontSize="24"><text x="1080" y="410">Thành Sương</text><text x="350" y="580">Rừng Thì Thầm</text></g>
    </svg>
  );
}

export default function Home() {
  return (
    <main>
      <section className="hero">
        <MapArt />
        <div className="shell">
          <div className="hero-copy">
            <span className="kicker">Game nhập vai kỳ ảo cổ phong</span>
            <h1>Sương Lĩnh</h1>
            <p>Khám phá vùng đất phủ sương huyền bí, chọn lựa vận mệnh và khởi đầu huyền thoại nhập vai của chính bạn.</p>
            <div className="actions">
              <Link className="button" href="/dang-nhap">Tạo tài khoản</Link>
              <Link className="button button-secondary" href="#goi-nap">Xem bảng giá</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section world-section">
        <div className="shell">
          <div className="section-heading">
            <span className="kicker">Vùng đất chưa được kể hết</span>
            <h2>Mỗi con đường giữ một bí mật</h2>
            <p>Những dãy núi, rừng cổ và con sông lặng lẽ gặp nhau dưới màn sương. Hãy chọn hướng đi của riêng bạn.</p>
          </div>
          <div className="map-panel" role="img" aria-label="Bản đồ minh họa với rừng, sông và Thành Sương">
            <span className="map-label map-label-one">Rừng Thì Thầm</span>
            <span className="map-label map-label-two">Thành Sương</span>
          </div>
        </div>
      </section>

      {/* Ba lớp nhân vật - Gọi API GET /api/classes */}
      <ClassStats />

      {/* Bảng giá gói nạp - Gọi API GET /api/topup-packages */}
      <PackageTable />

      <section className="section">
        <div className="shell">
          <div className="section-heading">
            <span className="kicker">Bắt đầu hành trình</span>
            <h2>Ba bước đến Sương Lĩnh</h2>
          </div>
          <div className="steps">
            <article className="step">
              <h3>1. Đăng ký</h3>
              <p>Tạo tài khoản để nhận mã định danh người chơi và lưu hành trình nhân vật.</p>
            </article>
            <article className="step">
              <h3>2. Đăng nhập</h3>
              <p>Xác thực phiên chơi an toàn qua API Backend của hệ thống.</p>
            </article>
            <article className="step">
              <h3>3. Tạo nhân vật</h3>
              <p>Chọn lớp Chiến Binh, Pháp Sư hoặc Cung Thủ và bước chân vào thế giới Sương Lĩnh.</p>
            </article>
          </div>
          <div className="actions" style={{ justifyContent: "center", marginTop: "2.5rem" }}>
            <Link className="button" href="/dang-nhap">Tham gia ngay</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
