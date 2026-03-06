export default function Toast({ message, visible, isError }) {
  return (
    <div
      className={`toast ${visible ? "show" : ""}`}
      style={{ background: isError ? "#9f2d2d" : "#1e1d1a" }}
      aria-live="polite"
    >
      {message}
    </div>
  );
}
