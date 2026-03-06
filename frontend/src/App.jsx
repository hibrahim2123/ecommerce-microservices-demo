import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api/client";
import UsersPanel from "./components/UsersPanel";
import ProductsPanel from "./components/ProductsPanel";
import OrdersPanel from "./components/OrdersPanel";
import SummaryPanel from "./components/SummaryPanel";
import Toast from "./components/Toast";

export default function App() {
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

  const toastTimeoutRef = useRef(null);

  function showToast(message, isError = false) {
    setToast({ message: String(message || "Islem tamamlandi"), isError, visible: true });

    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }

    toastTimeoutRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 1800);
  }

  async function loadHealth() {
    try {
      const health = await api.getHealth();
      setApiStatus(`API OK | timeout ${health.upstreamTimeoutMs}ms`);
    } catch (error) {
      setApiStatus(`API error: ${error.message}`);
    }
  }

  async function loadUsers() {
    const payload = await api.getUsers();
    setUsers(Array.isArray(payload) ? payload : []);
  }

  async function loadProducts() {
    const payload = await api.getProducts(productFilter);
    setProducts(Array.isArray(payload) ? payload : []);
  }

  async function loadOrders() {
    const payload = await api.getOrders();
    setOrders(Array.isArray(payload) ? payload : []);
  }

  async function loadSummary() {
    const payload = await api.getOrdersSummary();
    setSummary(payload && typeof payload === "object" ? payload : { totalOrders: 0, revenue: 0, byStatus: {} });
  }

  async function refreshAll() {
    await Promise.all([loadHealth(), loadUsers(), loadProducts(), loadOrders(), loadSummary()]);
  }

  useEffect(() => {
    refreshAll().catch((error) => showToast(error.message, true));
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current);
      }
    };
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
      await api.createUser({
        name: newUser.name.trim(),
        email: newUser.email.trim()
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
      await api.createProduct({
        name: newProduct.name.trim(),
        category: newProduct.category.trim(),
        price: Number(newProduct.price),
        stock: Number(newProduct.stock)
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
      await api.createOrder({
        userId: Number(newOrder.userId),
        items: [{ productId: Number(newOrder.productId), quantity: Number(newOrder.quantity) }]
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
        <h1>ShopSphere Dashboard (React App)</h1>
        <p className="subtitle">Users, products, and orders from one place. All actions flow through API Gateway.</p>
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
        <UsersPanel
          users={users}
          userForm={newUser}
          setUserForm={setNewUser}
          onRefresh={() => loadUsers().catch((error) => showToast(error.message, true))}
          onSubmit={handleCreateUser}
        />

        <ProductsPanel
          products={products}
          filterDraft={productFilterDraft}
          setFilterDraft={setProductFilterDraft}
          onFilterSubmit={handleProductFilterSubmit}
          productForm={newProduct}
          setProductForm={setNewProduct}
          onRefresh={() => loadProducts().catch((error) => showToast(error.message, true))}
          onCreate={handleCreateProduct}
        />

        <OrdersPanel
          orders={orders}
          orderForm={newOrder}
          setOrderForm={setNewOrder}
          onRefresh={() => loadOrders().catch((error) => showToast(error.message, true))}
          onCreate={handleCreateOrder}
        />

        <SummaryPanel
          summary={summary}
          summaryText={summaryText}
          onRefresh={() => loadSummary().catch((error) => showToast(error.message, true))}
        />
      </main>

      <Toast message={toast.message} visible={toast.visible} isError={toast.isError} />
    </>
  );
}
