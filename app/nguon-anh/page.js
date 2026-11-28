import Link from "next/link";

export const metadata = {
  title: "Nguồn gốc hình ảnh & Mỹ thuật — Sương Lĩnh",
  description: "Minh bạch về tài nguyên thiết kế, hình học vector SVG và phong cách đồ họa nội bộ của Sương Lĩnh.",
};

export default function ImageSourcesPage() {
  return (
    <main className="page-main">
      <div className="shell">
        <div style={{ maxWidth: "760px", marginBottom: "3rem" }}>
          <span className="kicker">Minh bạch tư liệu & bản quyền</span>
          <h1 className="page-title">Nguồn gốc tư liệu mỹ thuật</h1>
          <p className="page-intro">
            Dự án Sương Lĩnh hướng đến sự nguyên bản, đậm chất thẩm mỹ cổ phong huyền ảo. Mọi yếu tố đồ họa, bản đồ
            và biểu tượng đều được tạo dựng nội bộ bằng SVG và mã CSS, tuyệt đối không sử dụng hình ảnh thương mại bên ngoài.
          </p>
        </div>

        <ul className="source-list">
          <li>
            <strong>1. Bản đồ vùng núi & dòng sông Sương Lĩnh (Hero Vector SVG)</strong>
            <span>
              Tác giả: Dự án Sương Lĩnh. Vẽ bằng mã vector SVG nội bộ với các đường cong Bezier và gradient ánh sương hoàng hôn,
              không sử dụng bất kỳ tệp hình ảnh bitmap nào tải từ internet.
            </span>
          </li>
          <li>
            <strong>2. Bản đồ địa hình sa bàn (CSS Art Panel)</strong>
            <span>
              Tác giả: Dự án Sương Lĩnh. Được tạo hình hoàn toàn từ các lớp giả lập CSS (`::before`, `::after`, đường chiếu cắt góc),
              mô phỏng sa bàn chiến thuật của vùng đất huyền thoại.
            </span>
          </li>
          <li>
            <strong>3. Biểu tượng ba lớp nhân vật (Warrior, Mage, Archer)</strong>
            <span>
              Tác giả: Sử dụng hệ thống glyphs và ký tự văn bản cổ (Unicode Runic ᛉ, hoa tuyết ✳, tia chớp ⌁, kiếm ⚔, cung 🏹)
              kết hợp kỹ thuật text-shadow và typography nghệ thuật, không nạp icon pack thương mại nặng nề.
            </span>
          </li>
          <li>
            <strong>4. Kiểu chữ & Typography</strong>
            <span>
              Sử dụng bộ font <em>Playfair Display</em> (Google Fonts) cho tiêu đề mang phong cách sử thi, và <em>Plus Jakarta Sans</em> cho
              văn bản đọc với độ nét cao, tương thích toàn diện và chuẩn mực với hệ ký tự tiếng Việt có dấu.
            </span>
          </li>
        </ul>

        <div style={{ marginTop: "3rem" }}>
          <Link href="/" className="button button-secondary">
            ← Quay lại trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
