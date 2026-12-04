import { test, expect } from "@playwright/test";

const PUBLIC_ROUTES = [
  { path: "/", label: "trang chủ" },
  { path: "/dang-nhap", label: "đăng nhập" },
  { path: "/nguon-anh", label: "nguồn hình ảnh" },
];

test.describe("frontend audit — public routes", () => {
  test.beforeEach(async ({ page }) => {
    page.__auditErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") page.__auditErrors.push(msg.text());
    });
    page.on("pageerror", (err) => page.__auditErrors.push(err.message));
    page.on("requestfailed", (req) =>
      page.__auditErrors.push(`failed ${req.method()} ${req.url()}`)
    );
    page.on("response", (res) => {
      if (res.status() >= 400 && res.url().includes("/api/")) {
        page.__auditErrors.push(`API ${res.status()} ${res.url()}`);
      }
    });
  });

  for (const { path, label } of PUBLIC_ROUTES) {
    test(`${label} loads OK on desktop`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response.status()).toBe(200);
      await expect(page).toHaveTitle(/Sương Lĩnh/);
      expect(page.__auditErrors).toEqual([]);
    });

    test(`${label} loads OK on mobile 390x844`, {
      tag: ["@mobile"],
    }, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const response = await page.goto(path);
      expect(response.status()).toBe(200);
      expect(page.__auditErrors).toEqual([]);
    });
  }

  test("home has hero heading and action links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Sương Lĩnh/, exact: true }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Tạo tài khoản/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Xem bảng giá/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Tham gia ngay/ })).toBeVisible();
  });

  test("home navigation links visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Ba lớp/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Nạp tiền/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Tài khoản/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Đăng nhập/ })).toBeVisible();
  });

  test("navigation click changes route", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Đăng nhập/ }).click();
    await expect(page).toHaveURL(/.*\/dang-nhap/);
    await expect(page.getByRole("heading", { name: /Cổng vào Sương Lĩnh/ })).toBeVisible();
  });

  test("login form fields and submit button", async ({ page }) => {
    await page.goto("/dang-nhap");
    await expect(page.getByLabel(/^Tên đăng nhập$/, { exact: true }).first()).toBeVisible();
    await expect(page.getByLabel(/^Mật khẩu$/, { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Bước vào Sương Lĩnh/ })).toBeVisible();
  });

  test("self-hosted fonts are requested, no external Google Fonts", async ({ page }) => {
    const fontRequests = [];
    page.on("request", (req) => {
      if (req.resourceType() === "font") fontRequests.push(req.url());
    });
    await page.goto("/");
    await page.waitForTimeout(1500);
    expect(fontRequests.length).toBeGreaterThan(0);
    const external = fontRequests.filter(
      (u) => u.includes("fonts.gstatic.com") || u.includes("fonts.googleapis.com")
    );
    expect(external).toEqual([]);
    const selfHosted = fontRequests.filter((u) => u.includes("_next/static/media"));
    expect(selfHosted.length).toBe(fontRequests.length);
  });

  test("protected routes redirect to login when not authenticated", async ({ page }) => {
    await page.goto("/tai-khoan");
    await expect(page).toHaveURL(/.*\/dang-nhap/);
    await page.goto("/nap-tien");
    await expect(page).toHaveURL(/.*\/dang-nhap/);
  });
});

test.describe("frontend audit — login flow", () => {
  test("invalid login shows error message", async ({ page }) => {
    await page.goto("/dang-nhap");
    const loginForm = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: /Bước vào Sương Lĩnh/ }) });
    await loginForm.getByLabel(/^Tên đăng nhập$/, { exact: true }).fill("nonexistent-user");
    await loginForm.getByLabel(/^Mật khẩu$/, { exact: true }).fill("WrongPassword@123");
    const loginResponse = page.waitForResponse((res) =>
      res.url().includes("/api/auth/login") && res.request().method() === "POST"
    );
    const loginResponsePromise = page.waitForResponse((res) =>
      res.url().includes("/api/auth/login") && res.request().method() === "POST"
    );
    await loginForm.getByRole("button", { name: /Bước vào Sương Lĩnh/ }).click();
    const res = await loginResponsePromise;
    await expect(res.status()).toBe(401);
    await expect(loginForm.getByRole("alert").first()).toBeVisible();
    await expect(page.getByText(/Sai tên đăng nhập hoặc mật khẩu/)).toBeVisible();
    await expect(page).toHaveURL(/.*\/dang-nhap/);
  });
});
