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
    <Modal title="Add Room" onClose={onClose}>
      <form className="adm-form" onSubmit={submit}>
        <label>
          Room type
          <input
            className="adm-input"
            required
            maxLength={50}
            list="adm-room-types"
            value={form.type}
            onChange={set("type")}
            placeholder="e.g. Deluxe"
          />
          <datalist id="adm-room-types">
            {types.map((t) => <option key={t} value={t} />)}
          </datalist>
          <small className="adm-hint">Using an existing type adds one more room of that type.</small>
        </label>
        <label>
          Price per night (Rp)
          <input className="adm-input" required type="number" min="1" step="1000" value={form.price} onChange={set("price")} />
        </label>
        <label>
          Capacity (guests)
          <input className="adm-input" required type="number" min="1" max="20" value={form.capacity} onChange={set("capacity")} />
        </label>
        <div className="adm-modal__actions">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="adm-btn adm-btn--primary">Add room</button>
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
      title: `Delete room #${room.id} (${room.type})?`,
      message: "This room will be removed permanently.",
      confirmLabel: "Delete room",
      danger: true,
      onConfirm: () => run(() => adminApi.deleteRoom(room.id)),
    });

  return (
    <>
      <PageHead
        eyebrow="Inventory"
        title="Rooms"
        subtitle="Each row is one physical room. Guests only choose a type, and a free room of that type is assigned automatically."
      >
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setAdding(true)}>+ Add room</button>
      </PageHead>

      <section className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Room</th><th>Type</th><th>Price / night</th><th>Capacity</th><th>Bookings</th><th>Status</th>
                <th className="adm-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.rooms.map((r) => (
                <tr key={r.id}>
                  <td className="adm-muted">#{r.id}</td>
                  <td className="adm-strong">{r.type}</td>
                  <td>{rupiah(r.price)}</td>
                  <td>{r.capacity} guests</td>
                  <td>{r.bookingCount}</td>
                  <td><Badge kind={r.status} /></td>
                  <td className="adm-right adm-actions">
                    <button type="button" className="adm-link" onClick={() => toggle(r)}>
                      {r.status === "available" ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      className="adm-link adm-link--danger"
                      disabled={r.bookingCount > 0}
                      title={r.bookingCount > 0 ? "Has booking history. Deactivate instead." : "Delete room"}
                      onClick={() => remove(r)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {data.rooms.length === 0 && <tr><td className="adm-empty" colSpan={7}>No rooms yet.</td></tr>}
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
