export default function UsersPanel({ users, userForm, setUserForm, onRefresh, onSubmit }) {
  return (
    <section className="card reveal" style={{ "--delay": "0.08s" }}>
      <div className="card-head">
        <h2>Kullanicilar</h2>
        <button className="btn btn-ghost" onClick={onRefresh}>Yenile</button>
      </div>

      <form className="form compact" onSubmit={onSubmit}>
        <input
          placeholder="Ad Soyad"
          required
          value={userForm.name}
          onChange={(event) => setUserForm((prev) => ({ ...prev, name: event.target.value }))}
        />
        <input
          placeholder="E-posta"
          type="email"
          required
          value={userForm.email}
          onChange={(event) => setUserForm((prev) => ({ ...prev, email: event.target.value }))}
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
  );
}
