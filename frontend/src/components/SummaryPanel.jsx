import { formatCurrency } from "../utils/format";

export default function SummaryPanel({ summary, summaryText, onRefresh }) {
  return (
    <section className="card wide reveal" style={{ "--delay": "0.32s" }}>
      <div className="card-head">
        <h2>Orders Summary</h2>
        <button className="btn btn-ghost" onClick={onRefresh}>Yenile</button>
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
  );
}
