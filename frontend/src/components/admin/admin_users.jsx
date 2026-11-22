import { adminApi } from "../../data/adminservice.js";
import { PageHead, Badge } from "./admin_ui.jsx";

function AdminUsers({ data, meId, run, askConfirm }) {
  const remove = (u) =>
    askConfirm({
      title: `Delete ${u.username}?`,
      message: "This account will be removed permanently.",
      confirmLabel: "Delete user",
      danger: true,
      onConfirm: () => run(() => adminApi.deleteUser(u.id)),
    });

  return (
    <>
      <PageHead eyebrow="Accounts" title="Users" subtitle="Everyone with an account. Users who already have bookings can’t be deleted." />

      <section className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>User ID</th><th>Username</th><th>Email</th><th>Role</th><th>Bookings</th>
                <th className="adm-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="adm-muted">{u.id}</td>
                  <td className="adm-strong">
                    {u.username}
                    {u.id === meId && <span className="adm-you">You</span>}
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
                        title={u.bookingCount > 0 ? "Has booking history." : "Delete user"}
                        onClick={() => remove(u)}
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {data.users.length === 0 && <tr><td className="adm-empty" colSpan={6}>No users yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export default AdminUsers;
