const { useEffect, useMemo, useState } = React;

function formatCurrency(value) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(Number(value || 0));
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

function App() {
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({ totalOrders: 0, revenue: 0, byStatus: {} });
  const [apiStatus, setApiStatus] = useState("API baglaniyor...");
  const [toast, setToast] = useState({ message: "", isError: false, visible: false });

  const [productFilter, setProductFilter] = useState({ q: "", category: "" });
  const [productFilterDraft, setProductFilterDraft] = useState({ q: "", category: "" });

  const [newUser, setNewUser] = useState({ name: "", email: "" });
  const [newProduct, setNewProduct] = useState({ name: "", category: "", price: "", stock: "" });
  const [newOrder, setNewOrder] = useState({ userId: "", productId: "", quantity: "1" });

  function showToast(message, isError = false) {
    setToast({ message: String(message || "Islem tamamlandi"), isError, visible: true });
    window.clearTimeout(showToast._timeout);
    showToast._timeout = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 1800);
  }

  async function loadHealth() {
    try {
      const health = await apiRequest("/health");
      setApiStatus(`API OK | timeout ${health.upstreamTimeoutMs}ms`);
    } catch (error) {
      setApiStatus(`API error: ${error.message}`);
    }
  }

  async function loadUsers() {
    const payload = await apiRequest("/api/users");
    setUsers(Array.isArray(payload) ? payload : []);
  }

  async function loadProducts() {
    const params = new URLSearchParams();
    if (productFilter.q) {
      params.set("q", productFilter.q);
    }

    if (productFilter.category) {
      params.set("category", productFilter.category);
    }

    const query = params.toString();
    const path = query ? `/api/products?${query}` : "/api/products";
    const payload = await apiRequest(path);
    setProducts(Array.isArray(payload) ? payload : []);
  }

  async function loadOrders() {
    const payload = await apiRequest("/api/orders");
    setOrders(Array.isArray(payload) ? payload : []);
  }

  async function loadSummary() {
    const payload = await apiRequest("/api/orders-summary");
    setSummary(payload && typeof payload === "object" ? payload : { totalOrders: 0, revenue: 0, byStatus: {} });
  }

  async function refreshAll() {
    await Promise.all([loadHealth(), loadUsers(), loadProducts(), loadOrders(), loadSummary()]);
  }

  useEffect(() => {
    refreshAll().catch((error) => showToast(error.message, true));
  }, []);

  useEffect(() => {
    loadProducts().catch((error) => showToast(error.message, true));
  }, [productFilter]);

  const summaryText = useMemo(() => {
    const byStatus = summary.byStatus || {};
    return Object.entries(byStatus)
      .map(([key, value]) => `${key}: ${value}`)
      .join(" | ") || "-";
  }, [summary]);

  async function handleCreateUser(event) {
    event.preventDefault();

    try {
      await apiRequest("/api/users", {
        method: "POST",
        body: JSON.stringify({
          name: newUser.name.trim(),
          email: newUser.email.trim()
        })
      });

      setNewUser({ name: "", email: "" });
      await loadUsers();
      showToast("Kullanici eklendi");
    } catch (error) {
      showToast(error.message, true);
    }
  }

  function handleProductFilterSubmit(event) {
    event.preventDefault();
    setProductFilter({
      q: productFilterDraft.q.trim(),
      category: productFilterDraft.category.trim()
    });
  }

  async function handleCreateProduct(event) {
    event.preventDefault();

    try {
      await apiRequest("/api/products", {
        method: "POST",
        body: JSON.stringify({
          name: newProduct.name.trim(),
          category: newProduct.category.trim(),
          price: Number(newProduct.price),
          stock: Number(newProduct.stock)
        })
      });

      setNewProduct({ name: "", category: "", price: "", stock: "" });
      await loadProducts();
      showToast("Urun eklendi");
    } catch (error) {
      showToast(error.message, true);
    }
  }

  async function handleCreateOrder(event) {
    event.preventDefault();

    try {
      await apiRequest("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          userId: Number(newOrder.userId),
          items: [
            {
              productId: Number(newOrder.productId),
              quantity: Number(newOrder.quantity)
            }
          ]
        })
      });

      setNewOrder({ userId: "", productId: "", quantity: "1" });
      await Promise.all([loadOrders(), loadProducts(), loadSummary()]);
      showToast("Siparis olusturuldu");
    } catch (error) {
      showToast(error.message, true);
    }
  }

  return (
    <>
      <div className="bg-orb bg-orb-1" aria-hidden="true"></div>
      <div className="bg-orb bg-orb-2" aria-hidden="true"></div>

      <header className="hero">
        <p className="eyebrow">Microcommerce Studio</p>
        <h1>ShopSphere Dashboard (React)</h1>
        <p className="subtitle">
          Users, products, and orders from one place. All actions flow through API Gateway.
        </p>
        <div className="hero-actions">
          <button
            className="btn btn-primary"
            onClick={async () => {
              try {
                await refreshAll();
                showToast("Veriler guncellendi");
              } catch (error) {
                showToast(error.message, true);
              }
            }}
          >
            Tumu Yenile
          </button>
          <span className="chip">{apiStatus}</span>
        </div>
      </header>

      <main className="grid">
        <section className="card reveal" style={{ "--delay": "0.08s" }}>
          <div className="card-head">
            <h2>Kullanicilar</h2>
            <button
              className="btn btn-ghost"
              onClick={() => loadUsers().catch((error) => showToast(error.message, true))}
            >
              Yenile
            </button>
          </div>

          <form className="form compact" onSubmit={handleCreateUser}>
            <input
              placeholder="Ad Soyad"
              required
              value={newUser.name}
              onChange={(event) => setNewUser((prev) => ({ ...prev, name: event.target.value }))}
            />
            <input
              placeholder="E-posta"
              type="email"
              required
              value={newUser.email}
              onChange={(event) => setNewUser((prev) => ({ ...prev, email: event.target.value }))}
            />
            <button className="btn btn-primary" type="submit">Ekle</button>
          </form>

          <div className="list">
            {users.length === 0 && <div className="item">Kayit bulunamadi.</div>}
            {users.map((user) => (
              <article key={user.id} className="item">
                <div className="item-head"><strong>#{user.id} {user.name}</strong></div>
                <div className="meta">{user.email}</div>
              </article>
            ))}
          </div>
        </section>

        <section className="card reveal" style={{ "--delay": "0.16s" }}>
          <div className="card-head">
            <h2>Urunler</h2>
            <button
              className="btn btn-ghost"
              onClick={() => loadProducts().catch((error) => showToast(error.message, true))}
            >
              Yenile
            </button>
          </div>

          <form className="form compact" onSubmit={handleProductFilterSubmit}>
            <input
              placeholder="Ara (ornek: monitor)"
              value={productFilterDraft.q}
              onChange={(event) => setProductFilterDraft((prev) => ({ ...prev, q: event.target.value }))}
            />
            <input
              placeholder="Kategori (ornek: accessories)"
              value={productFilterDraft.category}
              onChange={(event) => setProductFilterDraft((prev) => ({ ...prev, category: event.target.value }))}
            />
            <button className="btn btn-ghost" type="submit">Filtrele</button>
          </form>

          <form className="form compact" onSubmit={handleCreateProduct}>
            <input
              placeholder="Urun adi"
              required
              value={newProduct.name}
              onChange={(event) => setNewProduct((prev) => ({ ...prev, name: event.target.value }))}
            />
            <input
              placeholder="Kategori"
              required
              value={newProduct.category}
              onChange={(event) => setNewProduct((prev) => ({ ...prev, category: event.target.value }))}
            />
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Fiyat"
              required
              value={newProduct.price}
              onChange={(event) => setNewProduct((prev) => ({ ...prev, price: event.target.value }))}
            />
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Stok"
              required
              value={newProduct.stock}
              onChange={(event) => setNewProduct((prev) => ({ ...prev, stock: event.target.value }))}
            />
            <button className="btn btn-primary" type="submit">Ekle</button>
          </form>

          <div className="list">
            {products.length === 0 && <div className="item">Urun bulunamadi.</div>}
            {products.map((product) => (
              <article key={product.id} className="item">
                <div className="item-head">
                  <strong>#{product.id} {product.name}</strong>
                  <span>{formatCurrency(product.price)}</span>
                </div>
                <div className="meta">Kategori: {product.category} | Stok: {product.stock}</div>
                <div className="meta">{product.description || "-"}</div>
              </article>
            ))}
          </div>
        </section>

        <section className="card reveal" style={{ "--delay": "0.24s" }}>
          <div className="card-head">
            <h2>Siparisler</h2>
            <button
              className="btn btn-ghost"
              onClick={() => loadOrders().catch((error) => showToast(error.message, true))}
            >
              Yenile
            </button>
          </div>

          <form className="form compact" onSubmit={handleCreateOrder}>
            <input
              type="number"
              min="1"
              placeholder="User ID"
              required
              value={newOrder.userId}
              onChange={(event) => setNewOrder((prev) => ({ ...prev, userId: event.target.value }))}
            />
            <input
              type="number"
              min="1"
              placeholder="Product ID"
              required
              value={newOrder.productId}
              onChange={(event) => setNewOrder((prev) => ({ ...prev, productId: event.target.value }))}
            />
            <input
              type="number"
              min="1"
              step="1"
              placeholder="Adet"
              required
              value={newOrder.quantity}
              onChange={(event) => setNewOrder((prev) => ({ ...prev, quantity: event.target.value }))}
            />
            <button className="btn btn-primary" type="submit">Siparis Olustur</button>
          </form>

          <div className="list">
            {orders.length === 0 && <div className="item">Siparis bulunamadi.</div>}
            {orders.map((order) => (
              <article key={order.id} className="item">
                <div className="item-head">
                  <strong>#{order.id} User {order.userId}</strong>
                  <span>{order.status}</span>
                </div>
                <div className="meta">Toplam: {formatCurrency(order.totalAmount)}</div>
                <div className="meta">Kalem: {Array.isArray(order.items) ? order.items.length : 0}</div>
              </article>
            ))}
          </div>
        </section>

        <section className="card wide reveal" style={{ "--delay": "0.32s" }}>
          <div className="card-head">
            <h2>Orders Summary</h2>
            <button
              className="btn btn-ghost"
              onClick={() => loadSummary().catch((error) => showToast(error.message, true))}
            >
              Yenile
            </button>
          </div>
          <div className="summary">
            <article className="metric">
              <h3>Total Orders</h3>
              <p>{summary.totalOrders ?? 0}</p>
            </article>
            <article className="metric">
              <h3>Revenue</h3>
              <p>{formatCurrency(summary.revenue)}</p>
            </article>
            <article className="metric">
              <h3>Status Dagilimi</h3>
              <p>{summaryText}</p>
            </article>
          </div>
        </section>
      </main>

      <div className={`toast ${toast.visible ? "show" : ""}`} style={{ background: toast.isError ? "#9f2d2d" : "#1e1d1a" }} aria-live="polite">
        {toast.message}
      </div>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
