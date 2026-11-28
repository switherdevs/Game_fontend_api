import Link from "next/link";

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

const classes = [
  { name: "Warrior", symbol: "ᛉ", text: "Đứng vững nơi tuyến đầu, bảo vệ đồng đội qua mọi trận chiến." },
  { name: "Mage", symbol: "✳", text: "Lắng nghe ma thuật cổ xưa và biến tri thức thành sức mạnh." },
  { name: "Archer", symbol: "⌁", text: "Băng qua rừng sâu, tìm đúng mục tiêu giữa màn sương." },
];

export default function Home() {
  return <main>
    <section className="hero"><MapArt/><div className="shell"><div className="hero-copy">
      <span className="kicker">Miền biên viễn đang thức giấc</span><h1>Sương Lĩnh,<br/>game nhập vai</h1>
      <p>Qua những lối mòn phủ sương, hành trình của bạn bắt đầu bằng một cái tên và một lựa chọn.</p>
      <div className="actions"><Link className="button" href="/dang-nhap">Tạo tài khoản</Link><Link className="button button-secondary" href="#lop">Xem ba lớp</Link></div>
    </div></div></section>
    <section className="section world-section"><div className="shell"><div className="section-heading"><span className="kicker">Vùng đất chưa được kể hết</span><h2>Mỗi con đường giữ một bí mật.</h2><p>Những dãy núi, rừng cổ và con sông lặng lẽ gặp nhau dưới màn sương. Hãy chọn hướng đi của riêng bạn.</p></div>
      <div className="map-panel" role="img" aria-label="Bản đồ minh họa với rừng, sông và Thành Sương"><span className="map-label map-label-one">Rừng Thì Thầm</span><span className="map-label map-label-two">Thành Sương</span></div>
    </div></section>
    <section className="section" id="lop"><div className="shell"><div className="section-heading"><span className="kicker">Chọn cách bạn bước vào huyền thoại</span><h2>Ba lớp, ba lời thề.</h2></div><div className="classes">{classes.map(item=><article className="class-card" key={item.name}><span className="class-symbol" aria-hidden="true">{item.symbol}</span><h3>{item.name}</h3><p>{item.text}</p></article>)}</div></div></section>
    <section className="section world-section"><div className="shell"><div className="section-heading"><span className="kicker">Luật chơi</span><h2>Những khởi đầu công bằng.</h2><p>Chỉ số khởi tạo và giới hạn được áp dụng trực tiếp bởi Game API.</p></div><div className="stats"><div className="stat"><strong>1–100</strong><span>Cấp nhân vật</span></div><div className="stat"><strong>100</strong><span>HP ban đầu</span></div><div className="stat"><strong>2–50</strong><span>Ký tự tên</span></div><div className="stat"><strong>6+</strong><span>Ký tự mật khẩu</span></div></div></div></section>
    <section className="section"><div className="shell"><div className="section-heading"><span className="kicker">Bắt đầu hành trình</span><h2>Ba bước đến Sương Lĩnh.</h2></div><div className="steps"><article className="step"><h3>Đăng ký</h3><p>Tạo tài khoản để lưu nhân vật của bạn.</p></article><article className="step"><h3>Đăng nhập</h3><p>Nhận vé vào cổng an toàn cho phiên chơi.</p></article><article className="step"><h3>Tạo nhân vật</h3><p>Đặt tên, chọn lớp rồi bước ra khỏi thành.</p></article></div><div className="actions"><Link className="button" href="/dang-nhap">Tạo tài khoản</Link></div></div></section>
  </main>;
}
