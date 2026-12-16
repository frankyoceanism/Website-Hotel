import { useState } from "react";
import { adminApi } from "../../data/adminservice.js";
import { PageHead, Badge, ConfirmDialog } from "./admin_ui.jsx";

function AdminUsers({ data, meId, run, askConfirm, meRole }) {
  const [roleModal, setRoleModal] = useState(null);

  const remove = (u) =>
    askConfirm({
      title: `Hapus ${u.username}?`,
      message: "Akun ini bakal dihapus permanen.",
      confirmLabel: "Hapus pengguna",
      danger: true,
      onConfirm: () => run(() => adminApi.deleteUser(u.id)),
    });

  const openRoleModal = (u) => {
    // Owner cannot change role of other owners or themselves
    if (u.role === "owner" || u.id === meId) return;
    setRoleModal({ user: u, newRole: u.role === "admin" ? "customer" : "admin" });
  };

  const handleRoleChange = async (user, newRole) => {
    try {
      await run(() => adminApi.updateUserRole(user.id, newRole));
      setRoleModal(null);
    } catch (e) {
      console.error("Role change failed:", e);
    }
  };

  const closeRoleModal = () => setRoleModal(null);

  // Determine if current user can manage roles (only owner)
  const canManageRoles = meRole === "owner";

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
                    {canManageRoles && u.role !== "owner" && u.id !== meId && (
                      <button
                        type="button"
                        className="adm-link"
                        onClick={() => openRoleModal(u)}
                      >
                        Ubah jadi {u.role === "admin" ? "Pelanggan" : "Admin"}
                      </button>
                    )}
                    {u.id !== meId && u.role !== "owner" && (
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
                    {u.role === "owner" && (
                      <span className="adm-muted">(Owner)</span>
                    )}
                  </td>
                </tr>
              ))}
              {data.users.length === 0 && <tr><td className="adm-empty" colSpan={6}>Belum ada pengguna.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {roleModal && (
        <ConfirmDialog
          title={`Ubah peran ${roleModal.user.username}?`}
          message={`Peran akan diubah dari ${roleModal.user.role === "admin" ? "Admin" : "Pelanggan"} menjadi ${roleModal.newRole === "admin" ? "Admin" : "Pelanggan"}.`}
          confirmLabel="Ya, ubah peran"
          danger={false}
          onConfirm={() => handleRoleChange(roleModal.user, roleModal.newRole)}
          onCancel={closeRoleModal}
        />
      )}
    </>
  );
}

export default AdminUsers;
