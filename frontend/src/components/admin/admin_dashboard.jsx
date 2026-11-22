import { PageHead, BookingsTable, rupiah } from "./admin_ui.jsx";

const icons = {
  rooms: <path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 15h18M6 10V7a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v3" />,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14c2 .6 3.5 2.2 3.5 5" /></>,
  bookings: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>,
  addons: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />,
};

function Stat({ label, value, note, icon, onClick }) {
  return (
    <button type="button" className="adm-stat" onClick={onClick}>
      <div className="adm-stat__top">
        <span>{label}</span>
        <span className="adm-stat__icon">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {icons[icon]}
          </svg>
        </span>
      </div>
      <div className="adm-stat__value">{value.toLocaleString("id-ID")}</div>
      <div className="adm-stat__note">{note}</div>
    </button>
  );
}

function Dashboard({ data, me, goTo, askCancel }) {
  const { rooms, users, bookings, addons } = data;

  const availableRooms = rooms.filter((r) => r.status === "available").length;
  const roomTypes = new Set(rooms.map((r) => r.type)).size;
  const customers = users.filter((u) => u.role === "customer").length;
  const paid = bookings.filter((b) => b.status === "paid");
  const pending = bookings.filter((b) => b.status === "pending").length;
  const availableAddons = addons.filter((a) => a.status === "available").length;

  // Pendapatan hanya dari booking Paid; Pending belum pasti jadi tidak dihitung
  const revenue = paid.reduce((sum, b) => sum + b.total, 0);

  return (
    <>
      <PageHead
        eyebrow="Operations at a glance"
        title="Dashboard Overview"
        subtitle={`Welcome back, ${me}. Here’s a quick look at today’s operations.`}
      />

      <div className="adm-stats">
        <Stat label="Total Rooms" icon="rooms" value={rooms.length} note={`${roomTypes} types · ${availableRooms} available`} onClick={() => goTo("rooms")} />
        <Stat label="Total Users" icon="users" value={users.length} note={`${customers} customers`} onClick={() => goTo("users")} />
        <Stat label="Total Bookings" icon="bookings" value={bookings.length} note={`${paid.length} paid · ${pending} pending`} onClick={() => goTo("bookings")} />
        <Stat label="Total Add-ons" icon="addons" value={addons.length} note={`${availableAddons} available`} onClick={() => goTo("addons")} />
      </div>

      <div className="adm-revenue">
        <div>
          <div className="adm-revenue__label">Revenue (Paid)</div>
          <div className="adm-revenue__note">Paid bookings only. Pending bookings are not counted.</div>
        </div>
        <div className="adm-revenue__value">{rupiah(revenue)}</div>
      </div>

      <section className="adm-card">
        <div className="adm-card__head">
          <div>
            <h2 className="adm-card__title">Recent Bookings</h2>
            <p className="adm-card__sub">Latest 5 bookings</p>
          </div>
          <button type="button" className="adm-link" onClick={() => goTo("bookings")}>
            View all bookings →
          </button>
        </div>
        <BookingsTable rows={bookings.slice(0, 5)} onCancel={askCancel} />
      </section>
    </>
  );
}

export default Dashboard;
