import { formatCurrency } from "../utils/format";

export default function OrdersPanel({ orders, orderForm, setOrderForm, onRefresh, onCreate }) {
  return (
    <section className="card reveal" style={{ "--delay": "0.24s" }}>
      <div className="card-head">
        <h2>Siparisler</h2>
        <button className="btn btn-ghost" onClick={onRefresh}>Yenile</button>
      </div>

      <form className="form compact" onSubmit={onCreate}>
        <input
          type="number"
          min="1"
          placeholder="User ID"
          required
          value={orderForm.userId}
          onChange={(event) => setOrderForm((prev) => ({ ...prev, userId: event.target.value }))}
        />
        <input
          type="number"
          min="1"
          placeholder="Product ID"
          required
          value={orderForm.productId}
          onChange={(event) => setOrderForm((prev) => ({ ...prev, productId: event.target.value }))}
        />
        <input
          type="number"
          min="1"
          step="1"
          placeholder="Adet"
          required
          value={orderForm.quantity}
          onChange={(event) => setOrderForm((prev) => ({ ...prev, quantity: event.target.value }))}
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
  );
}
