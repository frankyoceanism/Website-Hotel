import { useState } from "react";
import { adminApi } from "../../data/adminservice.js";
import { PageHead, Badge, Modal, rupiah } from "./admin_ui.jsx";

function RoomForm({ types, onSubmit, onClose }) {
  const [form, setForm] = useState({ type: "", price: "", capacity: 2 });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const done = await onSubmit({
      type: form.type.trim(),
      price: Number(form.price),
      capacity: Number(form.capacity),
    });
    if (done) onClose();
  };

  return (
    <Modal title="Tambah Kamar" onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <label>
          Tipe kamar
          <input
            className="adm-input"
            required
            maxLength={50}
            list="adm-room-types"
            value={form.type}
            onChange={set("type")}
            placeholder="mis. Deluxe"
          />
          <datalist id="adm-room-types">
            {types.map((t) => <option key={t} value={t} />)}
          </datalist>
          <small className="adm-hint">Pakai tipe yang udah ada, nanti tambah satu kamar tipe itu.</small>
        </label>
        <label>
          Harga per malam (Rp)
          <input className="adm-input" required type="number" min="1" step="1000" value={form.price} onChange={set("price")} />
        </label>
        <label>
          Kapasitas (tamu)
          <input className="adm-input" required type="number" min="1" max="20" value={form.capacity} onChange={set("capacity")} />
        </label>
        <div className="adm-modal__actions">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>Batal</button>
          <button type="submit" className="adm-btn adm-btn--primary">Tambah kamar</button>
        </div>
      </form>
    </Modal>
  );
}

function AdminRooms({ data, run, askConfirm }) {
  const [adding, setAdding] = useState(false);
  const types = [...new Set(data.rooms.map((r) => r.type))];

  const toggle = (room) =>
    run(() => adminApi.setRoomStatus(room.id, room.status === "available" ? "unavailable" : "available"));

  const remove = (room) =>
    askConfirm({
      title: `Hapus kamar #${room.id} (${room.type})?`,
      message: "Kamar ini bakal dihapus permanen.",
      confirmLabel: "Hapus kamar",
      danger: true,
      onConfirm: () => run(() => adminApi.deleteRoom(room.id)),
    });

  return (
    <>
      <PageHead
        eyebrow="Inventaris"
        title="Kamar"
        subtitle="Setiap baris adalah satu kamar fisik. Tamu pilih tipe, kamar kosong tipe itu otomatis ditetapkan."
      >
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setAdding(true)}>+ Tambah kamar</button>
      </PageHead>

      <section className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ID </th><th>Tipe</th><th>Harga / malam</th><th>Kapasitas</th><th>Booking</th><th>Status</th>
                <th className="adm-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.rooms.map((r) => (
                <tr key={r.id}>
                  <td className="adm-muted">#{r.id}</td>
                  <td className="adm-strong">{r.type}</td>
                  <td>{rupiah(r.price)}</td>
                  <td>{r.capacity} tamu</td>
                  <td>{r.bookingCount}</td>
                  <td><Badge kind={r.status} /></td>
                  <td className="adm-right adm-actions">
                    <button type="button" className="adm-link" onClick={() => toggle(r)}>
                      {r.status === "available" ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      className="adm-link adm-link--danger"
                      disabled={r.bookingCount > 0}
                      title={r.bookingCount > 0 ? "Udah punya riwayat booking. Nonaktifkan aja." : "Hapus kamar"}
                      onClick={() => remove(r)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {data.rooms.length === 0 && <tr><td className="adm-empty" colSpan={7}>Belum ada kamar.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {adding && (
        <RoomForm
          types={types}
          onClose={() => setAdding(false)}
          onSubmit={(body) => run(() => adminApi.addRoom(body))}
        />
      )}
    </>
  );
}

export default AdminRooms;
