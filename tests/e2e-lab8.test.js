import test from "node:test";
import assert from "node:assert/strict";

const BE_URL = "http://localhost:5254";
const FE_URL = "http://localhost:3000";

test("TC-B01: Trang chủ và API public (classes & topup-packages)", async () => {
  const feRes = await fetch(FE_URL);
  assert.equal(feRes.status, 200);
  const feHtml = await feRes.text();
  assert.ok(feHtml.includes("Sương Lĩnh"));
  assert.ok(feHtml.includes("viewport"));

  // Check public classes API
  const classesRes = await fetch(`${BE_URL}/api/classes`);
  assert.equal(classesRes.status, 200);
  const classes = await classesRes.json();
  assert.equal(classes.length, 3);
  const warrior = classes.find(c => c.name === "Warrior");
  const mage = classes.find(c => c.name === "Mage");
  const archer = classes.find(c => c.name === "Archer");
  assert.equal(warrior.baseHp, 150);
  assert.equal(mage.baseHp, 90);
  assert.equal(archer.baseHp, 110);

  // Check public packages API
  const pkgsRes = await fetch(`${BE_URL}/api/topup-packages`);
  assert.equal(pkgsRes.status, 200);
  const pkgs = await pkgsRes.json();
  assert.equal(pkgs.length, 4);
  assert.equal(pkgs[1].name, "Gói Bạc");
  assert.equal(pkgs[1].price, 50000);
  assert.equal(pkgs[1].totalXu, 525);
});

test("TC-B03 -> TC-B07: Đăng ký, Đăng nhập Player, Đổi MK và Quản lý nhân vật Mage", async () => {
  const ts = Date.now().toString().slice(-6);
  const username = `play_b${ts}`;
  const password = "Password@123";

  // TC-B03: Đăng ký
  const regRes = await fetch(`${BE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.match(regData.accountCode, /^GA[A-Z0-9]{6}$/);

  // TC-B04 & TC-B05: Đăng nhập Player
  const loginRes = await fetch(`${BE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.equal(loginData.role, "Player");
  assert.ok(loginData.token);
  const playerToken = loginData.token;
  const playerHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${playerToken}`,
  };

  // Profile check (TC-B05)
  const profileRes = await fetch(`${BE_URL}/api/accounts/me`, { headers: playerHeaders });
  const profile = await profileRes.json();
  assert.equal(profile.balance, 0);
  assert.equal(profile.accountCode, regData.accountCode);

  // TC-B06: Đổi mật khẩu (sai mật khẩu cũ và đúng)
  const failPwdRes = await fetch(`${BE_URL}/api/accounts/me/password`, {
    method: "PUT",
    headers: playerHeaders,
    body: JSON.stringify({ currentPassword: "WrongPassword@123", newPassword: "NewPassword@123" }),
  });
  assert.equal(failPwdRes.status, 400);

  const okPwdRes = await fetch(`${BE_URL}/api/accounts/me/password`, {
    method: "PUT",
    headers: playerHeaders,
    body: JSON.stringify({ currentPassword: password, newPassword: "NewPassword@123" }),
  });
  assert.equal(okPwdRes.status, 204);

  // TC-B07: Tạo nhân vật Mage rồi xóa
  const createCharRes = await fetch(`${BE_URL}/api/characters`, {
    method: "POST",
    headers: playerHeaders,
    body: JSON.stringify({ name: `Mage_${ts}`, classId: 2 }),
  });
  assert.equal(createCharRes.status, 201);
  const mageChar = await createCharRes.json();
  assert.equal(mageChar.className, "Mage");
  assert.equal(mageChar.hp, 90);
  assert.equal(mageChar.attack, 18);
  assert.equal(mageChar.defense, 4);

  // Delete character
  const delCharRes = await fetch(`${BE_URL}/api/characters/${mageChar.id}`, {
    method: "DELETE",
    headers: playerHeaders,
  });
  assert.equal(delCharRes.status, 204);

  // Verify character is gone
  const myCharsRes = await fetch(`${BE_URL}/api/characters`, { headers: playerHeaders });
  const myChars = await myCharsRes.json();
  assert.ok(!myChars.some(c => c.id === mageChar.id));
});

test("TC-B08 -> TC-B14: Quy trình Nạp tiền, Hủy đơn, Duyệt đơn, Trùng đơn, Từ chối và 403 Forbidden", async () => {
  const ts = Date.now().toString().slice(-6);
  const username = `top_b${ts}`;
  const password = "Password@123";

  // Tạo player
  const reg = await (await fetch(`${BE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  })).json();

  const login = await (await fetch(`${BE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  })).json();

  const pHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${login.token}` };

  // TC-B10: Player truy cập admin endpoint -> 403
  const forbRes = await fetch(`${BE_URL}/api/admin/accounts`, { headers: pHeaders });
  assert.equal(forbRes.status, 403);

  // TC-B08: Tạo đơn nạp Gói Bạc (PackageId = 2: 50.000 VND / 525 Xu)
  const order1Res = await fetch(`${BE_URL}/api/topups`, {
    method: "POST",
    headers: pHeaders,
    body: JSON.stringify({ packageId: 2 }),
  });
  assert.equal(order1Res.status, 201);
  const order1 = await order1Res.json();
  assert.equal(order1.status, "Pending");
  assert.equal(order1.amount, 50000);
  assert.equal(order1.xuReceived, 525);
  assert.equal(order1.transferContent, reg.accountCode);

  // Duplicate pending attempt -> 409
  const dupRes = await fetch(`${BE_URL}/api/topups`, {
    method: "POST",
    headers: pHeaders,
    body: JSON.stringify({ packageId: 1 }),
  });
  assert.equal(dupRes.status, 409);

  // TC-B09: Hủy đơn order1
  const cancelRes = await fetch(`${BE_URL}/api/topups/${order1.id}/cancel`, {
    method: "PUT",
    headers: pHeaders,
  });
  assert.equal(cancelRes.status, 200);

  // Tạo đơn mới để Admin duyệt
  const order2 = await (await fetch(`${BE_URL}/api/topups`, {
    method: "POST",
    headers: pHeaders,
    body: JSON.stringify({ packageId: 2 }),
  })).json();
  assert.equal(order2.status, "Pending");

  // Admin Login (TC-B11)
  const adminLogin = await (await fetch(`${BE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "admin", password: "Admin@123" }),
  })).json();
  assert.equal(adminLogin.role, "Admin");
  const aHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${adminLogin.token}` };

  // TC-B12: Admin Duyệt đơn Gói Bạc
  const approveRes = await fetch(`${BE_URL}/api/admin/topups/${order2.id}/approve`, {
    method: "PUT",
    headers: aHeaders,
  });
  assert.equal(approveRes.status, 200);

  // TC-B13: Duyệt lại đơn đã duyệt -> 409
  const dupApproveRes = await fetch(`${BE_URL}/api/admin/topups/${order2.id}/approve`, {
    method: "PUT",
    headers: aHeaders,
  });
  assert.equal(dupApproveRes.status, 409);

  // Kiểm tra số dư Player = 525 Xu
  const pProfile = await (await fetch(`${BE_URL}/api/accounts/me`, { headers: pHeaders })).json();
  assert.equal(pProfile.balance, 525);

  // TC-B14: Tạo đơn mới và Admin Từ chối
  const order3 = await (await fetch(`${BE_URL}/api/topups`, {
    method: "POST",
    headers: pHeaders,
    body: JSON.stringify({ packageId: 1 }),
  })).json();

  const rejectRes = await fetch(`${BE_URL}/api/admin/topups/${order3.id}/reject`, {
    method: "PUT",
    headers: aHeaders,
    body: JSON.stringify({ note: "Sai nội dung chuyển khoản" }),
  });
  assert.equal(rejectRes.status, 200);
  const rejectedOrder = await rejectRes.json();
  assert.equal(rejectedOrder.status, "Rejected");
  assert.equal(rejectedOrder.note, "Sai nội dung chuyển khoản");

  // Số dư không đổi sau khi từ chối
  const pProfile2 = await (await fetch(`${BE_URL}/api/accounts/me`, { headers: pHeaders })).json();
  assert.equal(pProfile2.balance, 525);
});

test("TC-B15 & TC-B17: Admin xóa nhân vật của Player & Thời gian tạo đơn múi giờ VN", async () => {
  const ts = Date.now().toString().slice(-6);
  const username = `adm_del_${ts}`;
  const password = "Password@123";

  // Tạo player và nhân vật
  await fetch(`${BE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const login = await (await fetch(`${BE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  })).json();
  const pHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${login.token}` };

  const char = await (await fetch(`${BE_URL}/api/characters`, {
    method: "POST",
    headers: pHeaders,
    body: JSON.stringify({ name: `Char_${ts}`, classId: 1 }),
  })).json();

  // Admin đăng nhập
  const adminLogin = await (await fetch(`${BE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "admin", password: "Admin@123" }),
  })).json();
  const aHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${adminLogin.token}` };

  // TC-B15: Admin xóa nhân vật của Player
  const delRes = await fetch(`${BE_URL}/api/admin/characters/${char.id}`, {
    method: "DELETE",
    headers: aHeaders,
  });
  assert.equal(delRes.status, 204);

  // Player kiểm tra nhân vật không còn
  const pChars = await (await fetch(`${BE_URL}/api/characters`, { headers: pHeaders })).json();
  assert.ok(!pChars.some(c => c.id === char.id));

  // TC-B17: Kiểm tra định dạng giờ Việt Nam trong Topups
  const topupRes = await fetch(`${BE_URL}/api/topups`, {
    method: "POST",
    headers: pHeaders,
    body: JSON.stringify({ packageId: 1 }),
  });
  const topupOrder = await topupRes.json();
  const createdAtUtc = new Date(topupOrder.createdAt);
  const localNow = new Date();
  const diffMinutes = Math.abs(localNow.getTime() - createdAtUtc.getTime()) / (1000 * 60);
  // Không được lệch quá 5 phút (so với UTC / Local)
  assert.ok(diffMinutes < 5, `Thời gian đơn nạp lệch ${diffMinutes} phút`);
});
