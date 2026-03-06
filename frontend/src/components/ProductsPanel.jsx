import { formatCurrency } from "../utils/format";

export default function ProductsPanel({
  products,
  filterDraft,
  setFilterDraft,
  onFilterSubmit,
  productForm,
  setProductForm,
  onRefresh,
  onCreate
}) {
  return (
    <section className="card reveal" style={{ "--delay": "0.16s" }}>
      <div className="card-head">
        <h2>Urunler</h2>
        <button className="btn btn-ghost" onClick={onRefresh}>Yenile</button>
      </div>

      <form className="form compact" onSubmit={onFilterSubmit}>
        <input
          placeholder="Ara (ornek: monitor)"
          value={filterDraft.q}
          onChange={(event) => setFilterDraft((prev) => ({ ...prev, q: event.target.value }))}
        />
        <input
          placeholder="Kategori (ornek: accessories)"
          value={filterDraft.category}
          onChange={(event) => setFilterDraft((prev) => ({ ...prev, category: event.target.value }))}
        />
        <button className="btn btn-ghost" type="submit">Filtrele</button>
      </form>

      <form className="form compact" onSubmit={onCreate}>
        <input
          placeholder="Urun adi"
          required
          value={productForm.name}
          onChange={(event) => setProductForm((prev) => ({ ...prev, name: event.target.value }))}
        />
        <input
          placeholder="Kategori"
          required
          value={productForm.category}
          onChange={(event) => setProductForm((prev) => ({ ...prev, category: event.target.value }))}
        />
        <input
          type="number"
          step="0.01"
          min="0"
          placeholder="Fiyat"
          required
          value={productForm.price}
          onChange={(event) => setProductForm((prev) => ({ ...prev, price: event.target.value }))}
        />
        <input
          type="number"
          min="0"
          step="1"
          placeholder="Stok"
          required
          value={productForm.stock}
          onChange={(event) => setProductForm((prev) => ({ ...prev, stock: event.target.value }))}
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
  );
}
