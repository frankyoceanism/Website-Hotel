import { useState } from "react";
import { adminApi } from "../../data/adminservice.js";
import { PageHead, Badge, Modal, rupiah } from "./admin_ui.jsx";

function AddonForm({ onSubmit, onClose }) {
  const [form, setForm] = useState({ name: "", price: "" });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const done = await onSubmit({ name: form.name.trim(), price: Number(form.price) });
    if (done) onClose();
  };

  return (
    <Modal title="Tambah Add-on" onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <label>
          Nama
          <input className="adm-input" required maxLength={100} value={form.name} onChange={set("name")} placeholder="mis. Sunset Cruise" />
        </label>
        <label>
          Harga (Rp)
          <input className="adm-input" required type="number" min="1" step="1000" value={form.price} onChange={set("price")} />
        </label>
        <div className="adm-modal__actions">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>Batal</button>
          <button type="submit" className="adm-btn adm-btn--primary">Tambah add-on</button>
        </div>
      </form>
    </Modal>
  );
}

function AdminAddons({ data, run, askConfirm }) {
  const [adding, setAdding] = useState(false);

  const toggle = (a) =>
    run(() => adminApi.setAddonStatus(a.id, a.status === "available" ? "unavailable" : "available"));

  const remove = (a) =>
    askConfirm({
      title: `Hapus ${a.name}?`,
      message: "Add-on ini bakal dihapus permanen.",
      confirmLabel: "Hapus add-on",
      danger: true,
      onConfirm: () => run(() => adminApi.deleteAddon(a.id)),
    });

  return (
    <>
      <PageHead eyebrow="Pengalaman" title="Add-on" subtitle="Pengalaman tambahan buat tamu. Bisa ditambahin ke booking.">
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setAdding(true)}>+ Tambah add-on</button>
      </PageHead>

      <section className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ID</th><th>Nama</th><th>Harga</th><th>Dipakai Di</th><th>Status</th>
                <th className="adm-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.addons.map((a) => (
                <tr key={a.id}>
                  <td className="adm-muted">{a.id}</td>
                  <td className="adm-strong">{a.name}</td>
                  <td>{rupiah(a.price)}</td>
                  <td>{a.usedCount} booking</td>
                  <td><Badge kind={a.status} /></td>
                  <td className="adm-right adm-actions">
                    <button type="button" className="adm-link" onClick={() => toggle(a)}>
                      {a.status === "available" ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      className="adm-link adm-link--danger"
                      disabled={a.usedCount > 0}
                      title={a.usedCount > 0 ? "Udah dipakai di booking. Nonaktifkan aja." : "Hapus add-on"}
                      onClick={() => remove(a)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {data.addons.length === 0 && <tr><td className="adm-empty" colSpan={6}>Belum ada add-on.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {adding && <AddonForm onClose={() => setAdding(false)} onSubmit={(body) => run(() => adminApi.addAddon(body))} />}
    </>
  );
}

export default AdminAddons;
