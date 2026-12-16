import { useState } from "react";
import { PageHead, BookingsTable, bookingRef } from "./admin_ui.jsx";
import { adminApi } from "../../data/adminservice.js";

const FILTERS = [
  ["all", "Semua"],
  ["pending", "Tertunda"],
  ["pending_verification", "Menunggu Verifikasi"],
  ["paid", "Dibayar"],
  ["cancelled", "Dibatalkan"],
];

function AdminBookings({ data, askCancel, askVerify, askReject, run }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const countOf = (key) =>
    key === "all" ? data.bookings.length : data.bookings.filter((b) => b.status === key).length;

  const q = query.trim().toLowerCase();
  const rows = data.bookings.filter((b) => {
    if (filter !== "all" && b.status !== filter) return false;
    if (!q) return true;
    return (
      bookingRef(b.id).toLowerCase().includes(q) ||
      b.username.toLowerCase().includes(q) ||
      b.room.toLowerCase().includes(q)
    );
  });

  const askToggleVisibility = (b) =>
    run(() => adminApi.setBookingVisibility(b.id, !b.visible));

  return (
    <>
      <PageHead
        eyebrow="Reservasi"
        title="Booking"
        subtitle="Semua reservasi dari website. Booking yang dibatalin nggak bisa dikembaliin."
      />

      <section className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-chips">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`adm-chip ${filter === key ? "is-active" : ""}`}
                onClick={() => setFilter(key)}
              >
                {label} <span>{countOf(key)}</span>
              </button>
            ))}
          </div>
          <input
            className="adm-input adm-search"
            type="search"
            placeholder="Cari ID, nama pengguna, atau kamar"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <BookingsTable rows={rows} onCancel={askCancel} onVerify={askVerify} onReject={askReject} onToggleVisibility={askToggleVisibility} />
      </section>
    </>
  );
}

export default AdminBookings;
