const state = {
  productFilter: {
    q: "",
    category: ""
  }
};

const elements = {
  apiStatus: document.getElementById("apiStatus"),
  usersList: document.getElementById("usersList"),
  productsList: document.getElementById("productsList"),
  ordersList: document.getElementById("ordersList"),
  summaryPanel: document.getElementById("summaryPanel"),
  toast: document.getElementById("toast")
};

function formatCurrency(value) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(Number(value || 0));
}

function showToast(message, isError = false) {
  if (!elements.toast) {
    return;
  }

  elements.toast.textContent = message;
  elements.toast.style.background = isError ? "#9f2d2d" : "#1e1d1a";
  elements.toast.classList.add("show");
  setTimeout(() => elements.toast.classList.remove("show"), 1800);
}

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
    const message = payload && typeof payload === "object"
      ? payload.message || payload.error || `Request failed (${response.status})`
      : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload ?? {};
}

function renderUsers(users) {
  const safeUsers = Array.isArray(users) ? users : [];

  if (!safeUsers.length) {
    elements.usersList.innerHTML = '<div class="item">Kayit bulunamadi.</div>';
    return;
  }

  elements.usersList.innerHTML = safeUsers
    .map(
      (user) => `
        <article class="item">
          <div class="item-head"><strong>#${user.id} ${user.name}</strong></div>
          <div class="meta">${user.email}</div>
        </article>
      `
    )
    .join("");
}

function renderProducts(products) {
  const safeProducts = Array.isArray(products) ? products : [];

  if (!safeProducts.length) {
    elements.productsList.innerHTML = '<div class="item">Urun bulunamadi.</div>';
    return;
  }

  elements.productsList.innerHTML = safeProducts
    .map(
      (product) => `
        <article class="item">
          <div class="item-head">
            <strong>#${product.id} ${product.name}</strong>
            <span>${formatCurrency(product.price)}</span>
          </div>
          <div class="meta">Kategori: ${product.category} | Stok: ${product.stock}</div>
          <div class="meta">${product.description || "-"}</div>
        </article>
      `
    )
    .join("");
}

function renderOrders(orders) {
  const safeOrders = Array.isArray(orders) ? orders : [];

  if (!safeOrders.length) {
    elements.ordersList.innerHTML = '<div class="item">Siparis bulunamadi.</div>';
    return;
  }

  elements.ordersList.innerHTML = safeOrders
    .map(
      (order) => `
        <article class="item">
          <div class="item-head">
            <strong>#${order.id} User ${order.userId}</strong>
            <span>${order.status}</span>
          </div>
          <div class="meta">Toplam: ${formatCurrency(order.totalAmount)}</div>
          <div class="meta">Kalem: ${order.items.length}</div>
        </article>
      `
    )
    .join("");
}

function renderSummary(summary) {
  const safeSummary = summary && typeof summary === "object" ? summary : {};
  const byStatus = safeSummary.byStatus || {};

  elements.summaryPanel.innerHTML = `
    <article class="metric">
      <h3>Total Orders</h3>
      <p>${safeSummary.totalOrders ?? 0}</p>
    </article>
    <article class="metric">
      <h3>Revenue</h3>
      <p>${formatCurrency(safeSummary.revenue)}</p>
    </article>
    <article class="metric">
      <h3>Status Dagilimi</h3>
      <p>${Object.entries(byStatus)
        .map(([key, value]) => `${key}: ${value}`)
        .join(" | ") || "-"}</p>
    </article>
  `;
}

async function loadHealth() {
  try {
    const health = await apiRequest("/health");
    elements.apiStatus.textContent = `API OK | timeout ${health.upstreamTimeoutMs}ms`;
  } catch (error) {
    elements.apiStatus.textContent = `API error: ${error.message}`;
  }
}

async function loadUsers() {
  const users = await apiRequest("/api/users");
  renderUsers(users);
}

async function loadProducts() {
  const params = new URLSearchParams();
  if (state.productFilter.q) {
    params.set("q", state.productFilter.q);
  }

  if (state.productFilter.category) {
    params.set("category", state.productFilter.category);
  }

  const query = params.toString();
  const path = query ? `/api/products?${query}` : "/api/products";
  const products = await apiRequest(path);
  renderProducts(products);
}

async function loadOrders() {
  const orders = await apiRequest("/api/orders");
  renderOrders(orders);
}

async function loadSummary() {
  const summary = await apiRequest("/api/orders-summary");
  renderSummary(summary);
}

async function refreshAll() {
  await Promise.all([loadHealth(), loadUsers(), loadProducts(), loadOrders(), loadSummary()]);
}

function wireEvents() {
  document.getElementById("refreshAllBtn").addEventListener("click", async () => {
    try {
      await refreshAll();
      showToast("Veriler guncellendi");
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("refreshUsersBtn").addEventListener("click", async () => {
    try {
      await loadUsers();
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("refreshProductsBtn").addEventListener("click", async () => {
    try {
      await loadProducts();
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("refreshOrdersBtn").addEventListener("click", async () => {
    try {
      await loadOrders();
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("refreshSummaryBtn").addEventListener("click", async () => {
    try {
      await loadSummary();
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("createUserForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") || "").trim(),
      email: String(form.get("email") || "").trim()
    };

    try {
      await apiRequest("/api/users", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      event.currentTarget.reset();
      await loadUsers();
      showToast("Kullanici eklendi");
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("productFilterForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    state.productFilter.q = String(form.get("q") || "").trim();
    state.productFilter.category = String(form.get("category") || "").trim();

    try {
      await loadProducts();
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("createProductForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") || "").trim(),
      category: String(form.get("category") || "").trim(),
      price: Number(form.get("price")),
      stock: Number(form.get("stock"))
    };

    try {
      await apiRequest("/api/products", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      event.currentTarget.reset();
      await loadProducts();
      showToast("Urun eklendi");
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("createOrderForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      userId: Number(form.get("userId")),
      items: [
        {
          productId: Number(form.get("productId")),
          quantity: Number(form.get("quantity"))
        }
      ]
    };

    try {
      await apiRequest("/api/orders", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      event.currentTarget.reset();
      await Promise.all([loadOrders(), loadProducts(), loadSummary()]);
      showToast("Siparis olusturuldu");
    } catch (error) {
      showToast(error.message, true);
    }
  });
}

async function bootstrap() {
  wireEvents();
  try {
    await refreshAll();
  } catch (error) {
    showToast(error.message, true);
  }
}

bootstrap();
