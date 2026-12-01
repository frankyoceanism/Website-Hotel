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

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Satu kamar fisik dianggap terisi pada `date` kalau ada booking (bukan cancelled)
// yang rentang tanggalnya mencakup date itu — logikanya sama persis seperti
// kamar_bentrok() di backend, cuma dihitung di sisi frontend dari data yang sudah ada.
function summarizeByType(rooms, bookings, date) {
  const occupied = new Set();
  for (const b of bookings) {
    if (b.status === "cancelled") continue;
    if (b.checkIn <= date && date < b.checkOut) occupied.add(b.roomId);
  }

  const byType = new Map();
  for (const r of rooms) {
    if (!byType.has(r.type)) byType.set(r.type, []);
    byType.get(r.type).push(r);
  }

  return [...byType.entries()].map(([type, list]) => ({
    type,
    total: list.length,
    active: list.filter((r) => r.status === "available").length,
    available: list.filter((r) => r.status === "available" && !occupied.has(r.id)).length,
  }));
}

function AvailabilitySummary({ rooms, bookings }) {
  const [date, setDate] = useState(todayStr());
  const summary = summarizeByType(rooms, bookings, date);

  return (
    <section className="adm-card">
      <div className="adm-card__head">
        <div>
          <h2 className="adm-card__title">Availability</h2>
          <p className="adm-card__sub">How many physical rooms of each type are free on the chosen date</p>
        </div>
        <label className="adm-field-inline">
          Checking
          <input type="date" className="adm-input" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr><th>Type</th><th>Total rooms</th><th>Active</th><th>Available on this date</th></tr>
          </thead>
          <tbody>
            {summary.map((s) => (
              <tr key={s.type}>
                <td className="adm-strong">{s.type}</td>
                <td>{s.total}</td>
                <td>{s.active}</td>
                <td>{s.available} / {s.active}</td>
              </tr>
            ))}
            {summary.length === 0 && <tr><td className="adm-empty" colSpan={4}>No rooms yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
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
                <th>ID </th><th>Type</th><th>Price / night</th><th>Capacity</th><th>Bookings</th><th>Status</th>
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
