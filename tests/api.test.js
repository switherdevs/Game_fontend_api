import test from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_API_URL = "http://localhost:5254";
const api = await import("../lib/api.js");
const format = await import("../lib/format.js");
const bank = await import("../lib/bank-demo.js");

test("callApi sends Bearer token and parses successful JSON", { concurrency: false }, async () => {
  globalThis.window = {};
  globalThis.localStorage = { getItem: key => key === "token" ? "test-token" : null };
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response(JSON.stringify([{ id: 3 }]), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  assert.deepEqual(await api.callApi("/api/characters"), [{ id: 3 }]);
  assert.equal(request.url, "http://localhost:5254/api/characters");
  assert.equal(request.options.headers.Authorization, "Bearer test-token");
  assert.equal(request.options.credentials, "include");
  delete globalThis.localStorage;
  delete globalThis.window;
});

test("callApi returns null for 204 without reading JSON", { concurrency: false }, async () => {
  globalThis.fetch = async () => new Response(null, { status: 204 });
  assert.equal(await api.callApi("/api/characters/4", "DELETE"), null);
});

test("callApi exposes API error message and status", { concurrency: false }, async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ message: "Tên đăng nhập đã tồn tại" }), { status: 409 });
  await assert.rejects(api.callApi("/api/auth/register", "POST", {}), error => error.status === 409 && error.message === "Tên đăng nhập đã tồn tại");
});

test("callApi throws 403 permission error", { concurrency: false }, async () => {
  globalThis.fetch = async () => new Response(null, { status: 403 });
  await assert.rejects(api.callApi("/api/admin/accounts"), error => error.status === 403 && error.message === "Bạn không có quyền thực hiện thao tác này.");
});

test("callApi maps network failure to the Lab message", { concurrency: false }, async () => {
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  await assert.rejects(api.callApi("/api/characters"), error => error.status === 0 && error.message.includes("Không kết nối được máy chủ API"));
});

test("saveLogin, getRole, and logout manage 3 keys", { concurrency: false }, async () => {
  const store = {};
  globalThis.window = {};
  globalThis.localStorage = {
    getItem: key => store[key] || null,
    setItem: (key, val) => { store[key] = String(val); },
    removeItem: key => { delete store[key]; },
  };
  globalThis.fetch = async () => new Response(null, { status: 204 });

  api.saveLogin("sample-token", "hero1", "Player");
  assert.equal(api.getToken(), "sample-token");
  assert.equal(api.getUsername(), "hero1");
  assert.equal(api.getRole(), "Player");

  await api.logout();
  assert.equal(api.getToken(), null);
  assert.equal(api.getUsername(), null);
  assert.equal(api.getRole(), null);

  delete globalThis.localStorage;
  delete globalThis.window;
});

test("format helpers work correctly", () => {
  assert.match(format.formatVnd(50000), /50[.,]000/);
  assert.equal(format.formatXu(1100), "1.100 Xu");
  assert.notEqual(format.formatDate("2026-11-30T10:00:00Z"), "-");
  assert.equal(format.formatDate(null), "-");
  assert.equal(bank.BANK_DEMO.bankName, "DEMO BANK");
});
