import { adminApi } from "../../data/adminservice.js";
import { PageHead, Badge } from "./admin_ui.jsx";

function AdminUsers({ data, meId, run, askConfirm }) {
  const remove = (u) =>
    askConfirm({
      title: `Hapus ${u.username}?`,
      message: "Akun ini bakal dihapus permanen.",
      confirmLabel: "Hapus pengguna",
      danger: true,
      onConfirm: () => run(() => adminApi.deleteUser(u.id)),
    });

  return (
    <>
      <PageHead eyebrow="Akun" title="Pengguna" subtitle="Semua yang punya akun. Kalau udah punya booking, nggak bisa dihapus." />

      <section className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ID Pengguna</th><th>Nama Pengguna</th><th>Email</th><th>Peran</th><th>Booking</th>
                <th className="adm-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="adm-muted">{u.id}</td>
                  <td className="adm-strong">
                    {u.username}
                    {u.id === meId && <span className="adm-you">Anda</span>}
                  </td>
                  <td>{u.email || <span className="adm-muted">—</span>}</td>
                  <td><Badge kind={u.role} /></td>
                  <td>{u.bookingCount}</td>
                  <td className="adm-right">
                    {u.id !== meId && (
                      <button
                        type="button"
                        className="adm-link adm-link--danger"
                        disabled={u.bookingCount > 0}
                        title={u.bookingCount > 0 ? "Udah punya riwayat booking." : "Hapus pengguna"}
                        onClick={() => remove(u)}
                      >
                        Hapus
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {data.users.length === 0 && <tr><td className="adm-empty" colSpan={6}>Belum ada pengguna.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export default AdminUsers;
