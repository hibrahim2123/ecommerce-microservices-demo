import { toErrorMessage } from "../utils/format";

async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });

  const contentType = response.headers.get("content-type") || "";
  let payload = null;

  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { message: text } : null;
  }

  if (!response.ok) {
    throw new Error(toErrorMessage(payload, response.status));
  }

  return payload ?? {};
}

export const api = {
  getHealth: () => apiRequest("/health"),
  getUsers: () => apiRequest("/api/users"),
  createUser: (payload) => apiRequest("/api/users", { method: "POST", body: JSON.stringify(payload) }),
  getProducts: (filter) => {
    const params = new URLSearchParams();
    if (filter.q) params.set("q", filter.q);
    if (filter.category) params.set("category", filter.category);
    const query = params.toString();
    return apiRequest(query ? `/api/products?${query}` : "/api/products");
  },
  createProduct: (payload) => apiRequest("/api/products", { method: "POST", body: JSON.stringify(payload) }),
  getOrders: () => apiRequest("/api/orders"),
  createOrder: (payload) => apiRequest("/api/orders", { method: "POST", body: JSON.stringify(payload) }),
  getOrdersSummary: () => apiRequest("/api/orders-summary")
};
