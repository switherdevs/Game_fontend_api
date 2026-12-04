import { test, expect } from "@playwright/test";

const BE = "http://localhost:5254";
const VN_TZ = "Asia/Ho_Chi_Minh";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

async function api(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

function uniqueName(prefix) {
  return `${prefix}${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
}

const PLAYER_PASSWORD = "Password@123";

async function createPlayer(prefix = "player") {
  const username = uniqueName(prefix);
  const reg = await api("/api/auth/register", {
    method: "POST",
    body: { username, password: PLAYER_PASSWORD },
  });
  expect(reg.status, "register phải trả 201").toBe(201);
  const login = await api("/api/auth/login", {
    method: "POST",
    body: { username, password: PLAYER_PASSWORD },
  });
  expect(login.status, "login phải trả 200").toBe(200);
  return {
    username,
    password: PLAYER_PASSWORD,
    accountCode: reg.data.accountCode,
    token: login.data.token,
    role: login.data.role,
  };
}

async function loginAdmin() {
  const res = await api("/api/auth/login", {
    method: "POST",
    body: { username: "admin", password: "Admin@123" },
  });
  expect(res.status, "admin login phải trả 200").toBe(200);
  expect(res.data.role).toBe("Admin");
  return { token: res.data.token, username: "admin", role: "Admin" };
}

/** Ghi 3 khóa localStorage rồi điều hướng (mô phỏng trạng thái đã đăng nhập). */
async function seedSession(page, { token, username, role }) {
  await page.goto("/dang-nhap");
  await page.evaluate(
    ([t, u, r]) => {
      localStorage.setItem("token", t);
      localStorage.setItem("username", u);
      localStorage.setItem("role", r);
    },
    [token, username, role]
  );
}

/** Đăng nhập qua UI thật (dùng cho TC-B04/B11). */
async function loginThroughUi(page, username, password) {
  await page.goto("/dang-nhap");
  // #heading-login là <h2> nằm cạnh <form> trong cùng <section class="panel">,
  // nên phải neo theo section rồi mới lấy form bên trong.
  const panel = page.locator("section.panel", { has: page.locator("#heading-login") });
  await panel.locator('form input[name="username"]').fill(username);
  await panel.locator('form input[name="password"]').fill(password);
  await panel.locator('form button[type="submit"]').click();
}

async function readLocalStorageKeys(page) {
  return page.evaluate(() => ({
    token: localStorage.getItem("token"),
    username: localStorage.getItem("username"),
    role: localStorage.getItem("role"),
    total: localStorage.length,
  }));
}

/** Cuộn xuống để DeferredSections (lazy) mount rồi chờ nội dung. */
async function loadHomeSections(page) {
  await page.goto("/");
  await page.locator(".hero").waitFor();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.locator(".class-card").first()).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".package-card").first()).toBeVisible({ timeout: 15000 });
}

function norm(s) {
  return (s || "").replace(/\s+/g, " ").trim();
}

/* ------------------------------------------------------------------ */
/* TC-B01 — Trang chủ ở 390 px: không cuộn ngang, 3 lớp, 4 gói        */
/* ------------------------------------------------------------------ */

test("TC-B01: Trang chủ 390px không cuộn ngang, 3 thẻ lớp đúng chỉ số, bảng 4 gói", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loadHomeSections(page);

  // Không cuộn ngang ở cấp trang
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth, "scrollWidth phải <= clientWidth ở 390px").toBeLessThanOrEqual(
    overflow.clientWidth + 1
  );

  // 3 thẻ lớp, chỉ số khớp API
  const cards = page.locator(".class-card");
  await expect(cards).toHaveCount(3);

  const classes = (await api("/api/classes")).data;
  expect(classes.map((c) => c.name).sort()).toEqual(["Archer", "Mage", "Warrior"]);

  for (const cls of classes) {
    const card = cards.filter({ has: page.locator("h3", { hasText: cls.name }) });
    await expect(card).toHaveCount(1);
    const text = norm(await card.innerText());
    expect(text, `${cls.name}: Máu (HP) = ${cls.baseHp}`).toMatch(
      new RegExp(`Máu \\(HP\\)\\s*${cls.baseHp}\\b`)
    );
    expect(text, `${cls.name}: Công = ${cls.baseAttack}`).toMatch(
      new RegExp(`Công\\s*${cls.baseAttack}\\b`)
    );
    expect(text, `${cls.name}: Thủ = ${cls.baseDefense}`).toMatch(
      new RegExp(`Thủ\\s*${cls.baseDefense}\\b`)
    );
  }

  // Bảng 4 gói
  const packages = (await api("/api/topup-packages")).data;
  expect(packages).toHaveLength(4);
  await expect(page.locator(".package-card")).toHaveCount(4);
  for (const pkg of packages) {
    const card = page.locator(".package-card").filter({ has: page.locator("h3", { hasText: pkg.name }) });
    await expect(card).toHaveCount(1);
  }
});

test("TC-B01b: Không cuộn ngang ở 390px trên mọi trang", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const player = await createPlayer("mob");
  await api("/api/characters", {
    method: "POST",
    token: player.token,
    body: { name: `Mob${Date.now().toString().slice(-6)}`, classId: 1 },
  });
  const admin = await loginAdmin();

  const routes = ["/", "/dang-nhap", "/nguon-anh", "/nap-tien", "/tai-khoan", "/quan-tri"];
  const results = [];

  for (const route of routes) {
    const isAdminRoute = route === "/quan-tri";
    await page.goto("/dang-nhap");
    await page.evaluate(
      ([t, u, r]) => {
        localStorage.setItem("token", t);
        localStorage.setItem("username", u);
        localStorage.setItem("role", r);
      },
      isAdminRoute
        ? [admin.token, admin.username, admin.role]
        : [player.token, player.username, player.role]
    );
    await page.goto(route);
    // Chờ dữ liệu mạng ổn định rồi mới đo
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(400);

    const m = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    results.push({ route, ...m, ok: m.scrollWidth <= m.clientWidth + 1 });
  }

  console.log("B01b overflow:", JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  expect(failed, `Các trang bị cuộn ngang ở 390px: ${JSON.stringify(failed)}`).toEqual([]);
});

/* ------------------------------------------------------------------ */
/* TC-B02 — BE tắt: hero vẫn hiện, khu chỉ số/bảng giá báo lỗi+Thử lại */
/* ------------------------------------------------------------------ */

test("TC-B02: BE không phản hồi thì hero vẫn hiện, khu chỉ số và bảng giá báo lỗi + nút Thử lại", async ({ page }) => {
  // Mô phỏng BE tắt bằng cách hủy toàn bộ request tới API (fetch ném lỗi mạng,
  // đúng như khi BE không chạy).
  let blocked = 0;
  await page.route(`${BE}/**`, (route) => {
    blocked += 1;
    return route.abort("connectionrefused");
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  // Hero và thế giới game vẫn hiện
  await expect(page.locator(".hero h1")).toHaveText("Sương Lĩnh");
  await expect(page.locator(".world-section").first()).toBeVisible();

  // Cuộn xuống để mount khu chỉ số + bảng giá
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  const retryButtons = page.getByRole("button", { name: "Thử lại" });
  await expect(retryButtons.first()).toBeVisible({ timeout: 15000 });
  expect(blocked, "phải có request API bị chặn").toBeGreaterThan(0);

  // Hai khu vực (chỉ số lớp + bảng giá) đều báo lỗi và có nút Thử lại
  const errorPanels = page.locator(".panel-error");
  await expect(errorPanels.first()).toBeVisible();
  const errorText = norm(await page.locator(".section").filter({ has: errorPanels.first() }).first().innerText());
  expect(errorText.length).toBeGreaterThan(0);
  console.log("B02 error text:", errorText);

  // Bấm Thử lại -> vẫn lỗi (BE vẫn tắt) nhưng nút phản hồi được
  const before = blocked;
  await retryButtons.first().click();
  await expect.poll(() => blocked, { timeout: 10000 }).toBeGreaterThan(before);
});

/* ------------------------------------------------------------------ */
/* TC-B03 — Tạo tài khoản mới: câu xanh có mã GA…                      */
/* ------------------------------------------------------------------ */

test("TC-B03: Tạo tài khoản mới hiện câu xanh kèm mã tài khoản GA…", async ({ page }) => {
  const username = uniqueName("reg");

  await page.goto("/dang-nhap");
  const regPanel = page.locator("section.panel", { has: page.locator("#heading-register") });
  await regPanel.locator('form input[name="username"]').fill(username);
  await regPanel.locator('form input[name="password"]').fill(PLAYER_PASSWORD);
  await regPanel.locator('form button[type="submit"]').click();

  const message = page.locator(".message-success").first();
  await expect(message).toBeVisible({ timeout: 15000 });
  const text = norm(await message.innerText());
  console.log("B03 message:", text);

  expect(text).toContain(username);
  expect(text, "câu xanh phải chứa mã tài khoản GA…").toMatch(/GA[A-Z0-9]{6}/);
});

/* ------------------------------------------------------------------ */
/* TC-B04/B05 — Đăng nhập Player, không có Quản trị, copy mã, số dư 0 */
/* ------------------------------------------------------------------ */

test("TC-B04+B05: Player đăng nhập sang /tai-khoan, nav không có Quản trị; sao chép mã TK, số dư 0 Xu", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const player = await createPlayer("nav");

  await loginThroughUi(page, player.username, player.password);

  await page.waitForURL("**/tai-khoan", { timeout: 20000 });
  // Trong lúc Next.js chuyển trang, DOM có thể còn giữ tiêu đề trang cũ,
  // nên neo theo đúng tiêu đề của trang tài khoản thay vì h1.page-title chung.
  await expect(page.getByRole("heading", { name: "Hồ sơ người chơi", exact: true })).toBeVisible({
    timeout: 20000,
  });

  // Thanh điều hướng không có Quản trị
  const nav = page.locator("nav.nav");
  await expect(nav.getByRole("link", { name: "Tài khoản" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Quản trị" })).toHaveCount(0);

  // 3 khóa localStorage
  const keys = await readLocalStorageKeys(page);
  expect(keys.token).toBeTruthy();
  expect(keys.username).toBe(player.username);
  expect(keys.role).toBe("Player");

  // Mã tài khoản hiển thị đúng
  const codeEl = page.locator("code").filter({ hasText: /^GA[A-Z0-9]{6}$/ }).first();
  await expect(codeEl).toBeVisible({ timeout: 15000 });
  const shownCode = norm(await codeEl.innerText());
  expect(shownCode).toBe(player.accountCode);

  // Sao chép -> clipboard đúng mã
  await page.getByRole("button", { name: "Sao chép" }).first().click();
  await expect(page.getByRole("button", { name: "Đã chép" }).first()).toBeVisible({ timeout: 5000 });
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip, "clipboard phải chứa đúng mã tài khoản").toBe(player.accountCode);

  // Số dư 0 Xu
  const profilePanel = page.locator("section.panel", { has: page.locator("#heading-profile") });
  await expect(profilePanel).toContainText("0 Xu");
});

/* ------------------------------------------------------------------ */
/* TC-B06 — Đổi mật khẩu: không khớp (không gọi API), sai cũ, đúng     */
/* ------------------------------------------------------------------ */

test("TC-B06: Đổi mật khẩu — nhập lại không khớp thì không có request; sai mật khẩu cũ báo đỏ; đúng báo xanh", async ({
  page,
}) => {
  const player = await createPlayer("pwd");
  await seedSession(page, player);

  const pwdRequests = [];
  page.on("request", (req) => {
    if (req.url().includes("/api/accounts/me/password")) pwdRequests.push(req.method());
  });

  await page.goto("/tai-khoan");
  const form = page.locator("form", { has: page.locator('input[name="currentPassword"]') });
  await expect(form).toBeVisible({ timeout: 15000 });

  const newPassword = "NewPass@12345";

  // 1) Nhập lại không khớp -> báo đỏ, KHÔNG có request
  await form.locator('input[name="currentPassword"]').fill(player.password);
  await form.locator('input[name="newPassword"]').fill(newPassword);
  await form.locator('input[name="confirmPassword"]').fill("Khac@12345");
  await form.locator('button[type="submit"]').click();

  await expect(form.locator(".message-error")).toBeVisible({ timeout: 5000 });
  expect(norm(await form.locator(".message-error").innerText())).toContain("không khớp");
  expect(pwdRequests, "không được gọi API khi nhập lại không khớp").toHaveLength(0);

  // 2) Sai mật khẩu cũ -> câu đỏ từ API
  await form.locator('input[name="currentPassword"]').fill("SaiMatKhau@999");
  await form.locator('input[name="newPassword"]').fill(newPassword);
  await form.locator('input[name="confirmPassword"]').fill(newPassword);
  await form.locator('button[type="submit"]').click();

  await expect.poll(() => pwdRequests.length, { timeout: 10000 }).toBeGreaterThan(0);
  const apiError = form.locator(".message-error");
  await expect(apiError).toBeVisible({ timeout: 15000 });
  const apiErrorText = norm(await apiError.innerText());
  console.log("B06 lỗi từ API:", apiErrorText);
  expect(apiErrorText).toContain("Mật khẩu hiện tại không đúng");

  // 3) Đúng -> câu xanh
  await form.locator('input[name="currentPassword"]').fill(player.password);
  await form.locator('input[name="newPassword"]').fill(newPassword);
  await form.locator('input[name="confirmPassword"]').fill(newPassword);
  await form.locator('button[type="submit"]').click();

  await expect(form.locator(".message-success")).toBeVisible({ timeout: 15000 });
  expect(norm(await form.locator(".message-success").innerText())).toContain("thành công");

  // Xác nhận mật khẩu mới dùng được
  const relogin = await api("/api/auth/login", {
    method: "POST",
    body: { username: player.username, password: newPassword },
  });
  expect(relogin.status).toBe(200);
});

/* ------------------------------------------------------------------ */
/* TC-B07 — Tạo nhân vật Mage, Xóa → Hủy, Xóa → OK                     */
/* ------------------------------------------------------------------ */

test("TC-B07: Tạo nhân vật Mage (HP 90, Công 18, Thủ 4); Xóa→Hủy giữ nguyên, Xóa→OK thì mất", async ({ page }) => {
  const player = await createPlayer("char");
  await seedSession(page, player);

  await page.goto("/tai-khoan");
  const createForm = page.locator("form", { has: page.locator('select[name="classId"]') });
  await expect(createForm).toBeVisible({ timeout: 15000 });

  const charName = `Mage${Date.now().toString().slice(-6)}`;
  await createForm.locator('input[name="name"]').fill(charName);
  // selectOption không nhận RegExp cho label -> tìm value của option chứa "Mage".
  const mageValue = await createForm
    .locator('select[name="classId"] option')
    .evaluateAll((opts) => {
      const hit = opts.find((o) => o.textContent.includes("Mage"));
      return hit ? hit.value : null;
    });
  expect(mageValue, "phải có option lớp Mage").not.toBeNull();
  await createForm.locator('select[name="classId"]').selectOption(mageValue);
  await createForm.locator('button[type="submit"]').click();

  await expect(createForm.locator(".message-success")).toBeVisible({ timeout: 15000 });

  const table = page.locator("table", { has: page.locator("th", { hasText: "Tên nhân vật" }) });
  await expect(table).toBeVisible();
  const row = table.locator("tbody tr", { hasText: charName });
  await expect(row).toHaveCount(1);

  const cells = (await row.locator("td").allInnerTexts()).map(norm);
  console.log("B07 row:", JSON.stringify(cells));
  // [Tên, Lớp, Cấp, HP, Công, Thủ, Thao tác]
  expect(cells[1]).toBe("Mage");
  expect(cells[2]).toBe("1");
  expect(cells[3], "HP Mage cấp 1").toBe("90");
  expect(cells[4], "Công Mage cấp 1").toBe("18");
  expect(cells[5], "Thủ Mage cấp 1").toBe("4");

  // Xóa -> Hủy: nhân vật vẫn còn
  page.once("dialog", (dialog) => dialog.dismiss());
  await row.getByRole("button", { name: "Xóa" }).click();
  await page.waitForTimeout(600);
  await expect(table.locator("tbody tr", { hasText: charName })).toHaveCount(1);

  // Xóa -> OK: nhân vật mất
  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Xóa" }).click();
  await expect(table.locator("tbody tr", { hasText: charName })).toHaveCount(0, { timeout: 15000 });

  // F5 vẫn không còn
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hồ sơ người chơi", exact: true })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByText("Bạn chưa có nhân vật nào trong tay")).toBeVisible({ timeout: 15000 });
  await expect(page.locator("tbody tr", { hasText: charName })).toHaveCount(0);
});

/* ------------------------------------------------------------------ */
/* TC-B08/B09 — Nạp tiền Gói Bạc rồi hủy đơn                           */
/* ------------------------------------------------------------------ */

test("TC-B08+B09: /nap-tien chọn Gói Bạc — DEMO, 50.000 ₫, nội dung = mã TK, đơn Chờ duyệt, nút gói khóa; hủy thì Đã hủy và mở lại", async ({
  page,
}) => {
  const player = await createPlayer("top");
  await seedSession(page, player);

  await page.goto("/nap-tien");
  await expect(page.locator("h1.page-title")).toHaveText("Nạp Xu Sương Lĩnh", { timeout: 15000 });

  // Chọn Gói Bạc
  const silverCard = page.locator("article", { has: page.locator("h3", { hasText: "Gói Bạc" }) });
  await expect(silverCard).toHaveCount(1);
  await silverCard.getByRole("button", { name: "Chọn gói này" }).click();

  const modal = page.getByRole("dialog", { name: /Xác nhận nạp tiền|Gói Bạc/ }).first();
  await expect(modal).toBeVisible();
  await expect(modal).toContainText(/50\.000\s*₫/);
  await modal.getByRole("button", { name: "Xác nhận nạp tiền" }).click();

  // Khu hướng dẫn DEMO
  const guide = page.locator("section.panel", { has: page.locator("h2", { hasText: "Hướng dẫn chuyển khoản" }) });
  await expect(guide).toBeVisible({ timeout: 15000 });
  await expect(guide).toContainText("DEMO");
  await expect(guide).toContainText(/50\.000\s*₫/);

  // Nội dung chuyển khoản = mã tài khoản
  const transferCode = norm(await guide.locator("code").first().innerText());
  expect(transferCode, "nội dung CK phải bằng mã tài khoản").toBe(player.accountCode);

  // Lịch sử có đơn Chờ duyệt
  const history = page.locator("section.panel", { has: page.locator("h2", { hasText: /Lịch sử nạp tiền/ }) });
  await expect(history).toContainText("Chờ duyệt");
  await expect(history.locator("tbody tr").first()).toContainText(player.accountCode === "" ? "" : /./);

  // Nút chọn gói bị khóa
  const packageButtons = page.getByRole("button", { name: /Đang chờ duyệt/ });
  const lockedCount = await packageButtons.count();
  expect(lockedCount, "cả 4 nút gói phải chuyển sang Đang chờ duyệt").toBe(4);
  for (let i = 0; i < lockedCount; i += 1) {
    await expect(packageButtons.nth(i)).toBeDisabled();
  }

  // TC-B09: Hủy đơn -> OK
  await guide.getByRole("button", { name: "Hủy đơn này" }).click();
  const cancelModal = page.getByRole("dialog", { name: /Hủy đơn nạp/ }).first();
  await expect(cancelModal).toBeVisible();
  await cancelModal.getByRole("button", { name: "Xác nhận hủy" }).click();

  // Đơn thành Đã hủy
  await expect(history).toContainText("Đã hủy", { timeout: 15000 });
  // Khu hướng dẫn ẩn
  await expect(guide).toHaveCount(0);
  // Nút chọn gói mở lại
  await expect(page.getByRole("button", { name: "Chọn gói này" })).toHaveCount(4, { timeout: 15000 });
});

/* ------------------------------------------------------------------ */
/* TC-B10 — Player gõ thẳng /quan-tri                                  */
/* ------------------------------------------------------------------ */

test("TC-B10: Player vào thẳng /quan-tri thấy khung chỉ dành cho quản trị viên và Network có 403", async ({
  page,
}) => {
  const player = await createPlayer("forb");
  await seedSession(page, player);

  const forbidden = [];
  page.on("response", (res) => {
    if (res.url().includes("/api/admin/")) forbidden.push(res.status());
  });

  await page.goto("/quan-tri");

  await expect(
    page.getByRole("heading", { name: "Trang này chỉ dành cho quản trị viên" })
  ).toBeVisible({ timeout: 15000 });

  await expect.poll(() => forbidden.includes(403), { timeout: 15000 }).toBe(true);
  console.log("B10 status /api/admin/*:", JSON.stringify(forbidden));
});

/* ------------------------------------------------------------------ */
/* TC-B11/B12 — Admin đăng nhập, duyệt đơn, Player nhận 525 Xu         */
/* ------------------------------------------------------------------ */

test("TC-B11+B12: Admin đăng nhập sang /quan-tri, nav có Quản trị, thấy đơn chờ; duyệt thì đơn rời danh sách và Player có 525 Xu", async ({
  page,
  browser,
}) => {
  const player = await createPlayer("appr");
  const order = await api("/api/topups", { method: "POST", token: player.token, body: { packageId: 2 } });
  expect(order.status, "tạo đơn Gói Bạc").toBe(201);

  // TC-B11: đăng nhập admin qua UI
  await loginThroughUi(page, "admin", "Admin@123");
  await page.waitForURL("**/quan-tri", { timeout: 20000 });

  const nav = page.locator("nav.nav");
  await expect(nav.getByRole("link", { name: "Quản trị" })).toBeVisible({ timeout: 10000 });

  const pendingTable = page.locator("table", { has: page.locator("th", { hasText: "Nội dung CK" }) });
  await expect(pendingTable).toBeVisible({ timeout: 15000 });

  const row = pendingTable.locator("tbody tr", { hasText: player.accountCode });
  await expect(row).toHaveCount(1, { timeout: 15000 });
  await expect(row).toContainText("Chờ duyệt");

  // TC-B12: Duyệt
  await row.getByRole("button", { name: "Duyệt" }).click();
  const modal = page.locator('[role="dialog"]', { has: page.locator("#modal-approve-title") }).first();
  await expect(modal).toBeVisible();
  await modal.getByRole("button", { name: /Duyệt đơn/ }).click();

  // Đơn rời danh sách chờ
  await expect(pendingTable.locator("tbody tr", { hasText: player.accountCode })).toHaveCount(0, {
    timeout: 15000,
  });

  // Player số dư 525 Xu, đơn Đã duyệt
  const profile = await api("/api/accounts/me", { token: player.token });
  expect(profile.data.balance, "số dư Player sau khi duyệt").toBe(525);

  // Kiểm tra trên web của Player
  const playerContext = await browser.newContext();
  const playerPage = await playerContext.newPage();
  await seedSession(playerPage, player);
  await playerPage.goto("/nap-tien");
  const history = playerPage.locator("section.panel", { has: playerPage.locator("h2", { hasText: /Lịch sử nạp tiền/ }) });
  await expect(history).toContainText("Đã duyệt", { timeout: 15000 });
  await playerPage.goto("/tai-khoan");
  await expect(
    playerPage.locator("section.panel", { has: playerPage.locator("#heading-profile") })
  ).toContainText("525 Xu", { timeout: 15000 });
  await playerContext.close();
});

/* ------------------------------------------------------------------ */
/* TC-B13 — Duyệt cùng một đơn ở 2 tab                                 */
/* ------------------------------------------------------------------ */

test("TC-B13: Duyệt cùng một đơn ở 2 tab — tab 2 báo “Đơn đã được xử lý trước đó”, số dư chỉ cộng 1 lần", async ({
  page,
  context,
}) => {
  const player = await createPlayer("race");
  const created = await api("/api/topups", { method: "POST", token: player.token, body: { packageId: 2 } });
  expect(created.status).toBe(201);

  const admin = await loginAdmin();
  await seedSession(page, admin);
  await page.goto("/quan-tri");

  const tab1 = page;
  const tab2 = await context.newPage();

  const table1 = tab1.locator("table", { has: tab1.locator("th", { hasText: "Nội dung CK" }) });
  await expect(table1.locator("tbody tr", { hasText: player.accountCode })).toHaveCount(1, { timeout: 15000 });

  await seedSession(tab2, admin);
  await tab2.goto("/quan-tri");
  const table2 = tab2.locator("table", { has: tab2.locator("th", { hasText: "Nội dung CK" }) });
  await expect(table2.locator("tbody tr", { hasText: player.accountCode })).toHaveCount(1, { timeout: 15000 });

  // Tab 1 duyệt thành công
  await table1.locator("tbody tr", { hasText: player.accountCode }).getByRole("button", { name: "Duyệt" }).click();
  // Modal duyệt: aria-labelledby="modal-approve-title" -> tên accessible là "#id – Gói …"
  const modal1 = tab1.locator('[role="dialog"]', { has: tab1.locator("#modal-approve-title") }).first();
  await expect(modal1).toBeVisible();
  await modal1.getByRole("button", { name: /Duyệt đơn/ }).click();
  await expect(table1.locator("tbody tr", { hasText: player.accountCode })).toHaveCount(0, { timeout: 15000 });

  // Tab 2 (dữ liệu cũ) duyệt lại -> 409 và phải đọc được thông điệp
  const statuses = [];
  tab2.on("response", (res) => {
    if (res.url().includes("/approve")) statuses.push(res.status());
  });

  await table2.locator("tbody tr", { hasText: player.accountCode }).getByRole("button", { name: "Duyệt" }).click();
  const modal2 = tab2.locator('[role="dialog"]', { has: tab2.locator("#modal-approve-title") }).first();
  await expect(modal2).toBeVisible();
  await modal2.getByRole("button", { name: /Duyệt đơn/ }).click();

  await expect(tab2.getByRole("alert").filter({ hasText: "Đơn đã được xử lý trước đó" })).toBeVisible({
    timeout: 15000,
  });
  await expect.poll(() => statuses.includes(409), { timeout: 15000 }).toBe(true);

  // Số dư chỉ cộng 1 lần
  const profile = await api("/api/accounts/me", { token: player.token });
  expect(profile.data.balance, "số dư phải chỉ cộng 1 lần = 525").toBe(525);

  await tab2.close();
});

/* ------------------------------------------------------------------ */
/* TC-B14 — Admin từ chối đơn kèm lý do                                */
/* ------------------------------------------------------------------ */

test("TC-B14: Admin từ chối đơn kèm lý do — Player thấy Từ chối + lý do, số dư không đổi", async ({ page, browser }) => {
  const player = await createPlayer("rej");
  const created = await api("/api/topups", { method: "POST", token: player.token, body: { packageId: 1 } });
  expect(created.status).toBe(201);

  const admin = await loginAdmin();
  await seedSession(page, admin);
  await page.goto("/quan-tri");

  const table = page.locator("table", { has: page.locator("th", { hasText: "Nội dung CK" }) });
  const row = table.locator("tbody tr", { hasText: player.accountCode });
  await expect(row).toHaveCount(1, { timeout: 15000 });

  const note = "Sai nội dung chuyển khoản";
  await row.getByRole("button", { name: "Từ chối" }).click();
  // Modal từ chối: aria-labelledby="modal-reject-title" -> tên accessible là "#id – username"
  const modal = page.locator('[role="dialog"]', { has: page.locator("#modal-reject-title") }).first();
  await expect(modal).toBeVisible();
  await modal.locator("textarea").fill(note);
  await modal.getByRole("button", { name: "Từ chối đơn" }).click();

  await expect(table.locator("tbody tr", { hasText: player.accountCode })).toHaveCount(0, { timeout: 15000 });

  // Player thấy Từ chối + lý do
  const playerContext = await browser.newContext();
  const playerPage = await playerContext.newPage();
  await seedSession(playerPage, player);
  await playerPage.goto("/nap-tien");
  const history = playerPage.locator("section.panel", { has: playerPage.locator("h2", { hasText: /Lịch sử nạp tiền/ }) });
  const playerRow = history.locator("tbody tr", { hasText: note });
  await expect(playerRow).toHaveCount(1, { timeout: 15000 });
  await expect(playerRow).toContainText("Từ chối");

  // Số dư không đổi
  const profile = await api("/api/accounts/me", { token: player.token });
  expect(profile.data.balance, "số dư không đổi sau khi bị từ chối").toBe(0);

  await playerContext.close();
});

/* ------------------------------------------------------------------ */
/* TC-B15 — Admin xóa nhân vật của Player                              */
/* ------------------------------------------------------------------ */

test("TC-B15: Admin xóa nhân vật của Player ở tab Nhân vật; Player F5 /tai-khoan thì nhân vật đó không còn", async ({
  page,
  browser,
}) => {
  const player = await createPlayer("del");
  const charName = `Del${Date.now().toString().slice(-6)}`;
  const created = await api("/api/characters", {
    method: "POST",
    token: player.token,
    body: { name: charName, classId: 3 },
  });
  expect(created.status).toBe(201);

  const admin = await loginAdmin();
  await seedSession(page, admin);
  await page.goto("/quan-tri");
  await page.getByRole("button", { name: "Nhân vật", exact: true }).click();

  const table = page.locator("table", { has: page.locator("th", { hasText: "Chủ sở hữu" }) });
  const row = table.locator("tbody tr", { hasText: charName });
  await expect(row).toHaveCount(1, { timeout: 15000 });

  await row.getByRole("button", { name: "Xóa" }).click();
  const modal = page.getByRole("dialog", { name: /Xóa nhân vật\?/ }).first();
  await expect(modal).toBeVisible();
  await modal.getByRole("button", { name: "Xóa nhân vật" }).click();
  await expect(table.locator("tbody tr", { hasText: charName })).toHaveCount(0, { timeout: 15000 });

  // Player F5 /tai-khoan -> không còn
  const playerContext = await browser.newContext();
  const playerPage = await playerContext.newPage();
  await seedSession(playerPage, player);
  await playerPage.goto("/tai-khoan");
  await expect(playerPage.locator("h1.page-title")).toHaveText("Hồ sơ người chơi", { timeout: 15000 });
  await playerPage.reload();
  await expect(playerPage.locator("h1.page-title")).toHaveText("Hồ sơ người chơi", { timeout: 15000 });
  await expect(playerPage.locator("tbody tr", { hasText: charName })).toHaveCount(0);
  await expect(playerPage.getByText("Bạn chưa có nhân vật nào trong tay")).toBeVisible({ timeout: 15000 });

  await playerContext.close();
});

/* ------------------------------------------------------------------ */
/* TC-B16 — Sửa token trong Local Storage thành chuỗi sai rồi F5      */
/* ------------------------------------------------------------------ */

test("TC-B16: Sửa token trong localStorage thành chuỗi sai rồi F5 /nap-tien — về /dang-nhap và 3 khóa bị xóa", async ({
  page,
}) => {
  const player = await createPlayer("tamper");
  await seedSession(page, player);

  await page.goto("/nap-tien");
  await expect(page.locator("h1.page-title")).toHaveText("Nạp Xu Sương Lĩnh", { timeout: 15000 });

  const before = await readLocalStorageKeys(page);
  expect(before.token).toBe(player.token);

  // Sửa token thành chuỗi sai
  await page.evaluate(() => localStorage.setItem("token", "chuoi-token-sai-hoan-toan"));
  await page.reload();

  await page.waitForURL("**/dang-nhap", { timeout: 20000 });

  const after = await readLocalStorageKeys(page);
  console.log("B16 localStorage sau F5:", JSON.stringify(after));
  expect(after.token, "token phải bị xóa").toBeNull();
  expect(after.username, "username phải bị xóa").toBeNull();
  expect(after.role, "role phải bị xóa").toBeNull();
});

/* ------------------------------------------------------------------ */
/* TC-B17 — Thời gian tạo đơn đúng giờ Việt Nam, không lệch 7 tiếng   */
/* ------------------------------------------------------------------ */

test("TC-B17: Thời gian tạo đơn trên web khớp đồng hồ Việt Nam, không lệch 7 tiếng", async ({ page }) => {
  const player = await createPlayer("time");
  const created = await api("/api/topups", { method: "POST", token: player.token, body: { packageId: 1 } });
  expect(created.status).toBe(201);
  expect(created.data.createdAt, "createdAt phải có hậu tố Z (UTC)").toMatch(/Z$/);

  await seedSession(page, player);
  await page.goto("/nap-tien");

  const history = page.locator("section.panel", { has: page.locator("h2", { hasText: /Lịch sử nạp tiền/ }) });
  const row = history.locator("tbody tr").first();
  await expect(row).toBeVisible({ timeout: 15000 });

  const rowText = norm(await row.innerText());
  console.log("B17 hàng lịch sử:", rowText);

  const m = rowText.match(/(\d{2}):(\d{2}):(\d{2})\s+(\d{2})\/(\d{2})\/(\d{4})/);
  expect(m, "phải đọc được thời gian dạng HH:mm:ss DD/MM/YYYY").not.toBeNull();

  const [, hh, mi, ss, dd, mm, yyyy] = m;
  const shownAsUtc = Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(mi), Number(ss));
  // Giờ hiển thị là giờ VN (UTC+7) -> quy đổi ngược để so với UTC thật
  const shownAsInstant = shownAsUtc - 7 * 3600 * 1000;
  const realInstant = new Date(created.data.createdAt).getTime();

  const diffMinutes = Math.abs(shownAsInstant - realInstant) / 60000;
  console.log(
    `B17 hiển thị=${hh}:${mi}:${ss} ${dd}/${mm}/${yyyy} | API=${created.data.createdAt} | lệch=${diffMinutes.toFixed(2)} phút`
  );
  expect(diffMinutes, "giờ hiển thị phải khớp giờ VN (lệch < 2 phút)").toBeLessThan(2);

  // Kiểm tra chéo: không lệch 7 tiếng
  expect(diffMinutes, "không được lệch 7 tiếng").toBeLessThan(60);
});
