const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

async function request(path, options = {}) {
  const token = localStorage.getItem("routewise_token");
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const defaultHeaders = isFormData
    ? { ...authHeaders }
    : { "Content-Type": "application/json", ...authHeaders };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const err = new Error(error.detail || "Request failed");
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export default request;
export { API_BASE_URL };
