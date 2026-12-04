const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Mục 13.1: localStorage giữ 3 khóa token / username / role.
// callApi tự gắn Authorization: Bearer <token> cho mọi request cần đăng nhập.
const TOKEN_KEY = "token";
const USERNAME_KEY = "username";
const ROLE_KEY = "role";

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

export function getUsername() {
  return typeof window === "undefined" ? null : localStorage.getItem(USERNAME_KEY);
}

export function getRole() {
  return typeof window === "undefined" ? null : localStorage.getItem(ROLE_KEY);
}

export function saveLogin(token, username, role) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);

  if (username) localStorage.setItem(USERNAME_KEY, username);
  else localStorage.removeItem(USERNAME_KEY);

  if (role) localStorage.setItem(ROLE_KEY, role);
  else localStorage.removeItem(ROLE_KEY);
}

export function logout() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USERNAME_KEY);
  localStorage.removeItem(ROLE_KEY);
}

export async function callApi(path, method = "GET", body) {
  if (!API_URL) throw Object.assign(new Error("Thiếu NEXT_PUBLIC_API_URL."), { status: 0 });
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw Object.assign(
      new Error("Không kết nối được máy chủ API. Hãy kiểm tra BE đã chạy chưa."),
      { status: 0 }
    );
  }

  if (response.status === 204) return null;
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (response.ok) return data;

  if (response.status === 401 && !data) {
    throw Object.assign(new Error("Phiên đăng nhập hết hạn, hãy đăng nhập lại."), { status: 401 });
  }
  if (response.status === 403) {
    throw Object.assign(new Error("Bạn không có quyền thực hiện thao tác này."), { status: 403 });
  }
  const firstValidation = data?.errors && Object.values(data.errors).flat()[0];
  throw Object.assign(new Error(data?.message || firstValidation || `Lỗi ${response.status}`), { status: response.status });
}
