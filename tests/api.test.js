import test from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_API_URL = "http://localhost:5254";
const api = await import("../lib/api.js");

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

test("callApi maps network failure to the Lab message", { concurrency: false }, async () => {
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  await assert.rejects(api.callApi("/api/characters"), error => error.status === 0 && error.message.includes("Không kết nối được máy chủ API"));
});
