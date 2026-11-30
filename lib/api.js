const API_URL = process.env.NEXT_PUBLIC_API_URL;

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem("token");
}

export function getUsername() {
  return typeof window === "undefined" ? null : localStorage.getItem("username");
}

export function getRole() {
  return typeof window === "undefined" ? null : localStorage.getItem("role");
}

export function saveLogin(token, username, role) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("token", token);
  else localStorage.removeItem("token");

  if (username) localStorage.setItem("username", username);
  else localStorage.removeItem("username");

  if (role) localStorage.setItem("role", role);
  else localStorage.removeItem("role");
}

export async function logout() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  localStorage.removeItem("role");
  try {
    await callApi("/api/auth/logout", "POST");
  } catch {
    // Ignore error if server is unreachable during logout
  }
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
      credentials: "include",
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw Object.assign(new Error("Không kết nối được máy chủ API. Hãy kiểm tra BE đã chạy chưa."), { status: 0 });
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
