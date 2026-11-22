// Semua pemanggilan data untuk halaman admin ada di sini.
// USE_MOCK = true  -> pakai data contoh (salinan isi hotel.sql), backend belum perlu siap.
// USE_MOCK = false -> pakai endpoint Flask /api/admin/... (kontraknya ada di bagian bawah file).

const USE_MOCK = true;

/* ===================== MODE ASLI (Flask) ===================== */

async function call(url, body) {
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, message: data.error || "Something went wrong." };
  return { ok: true, message: data.message || "Done.", ...data };
}

const real = {
  async getData() {
    const r = await call("/api/admin/data");
    if (!r.ok) return r;
    return { ok: true, data: { rooms: r.rooms, users: r.users, bookings: r.bookings, addons: r.addons } };
  },
  addRoom: (b) => call("/api/admin/rooms", b),
  setRoomStatus: (id, status) => call(`/api/admin/rooms/${id}/status`, { status }),
  deleteRoom: (id) => call(`/api/admin/rooms/${id}/delete`, {}),
  deleteUser: (id) => call(`/api/admin/users/${id}/delete`, {}),
  cancelBooking: (id) => call(`/api/admin/bookings/${id}/cancel`, {}),
  addAddon: (b) => call("/api/admin/addons", b),
  setAddonStatus: (id, status) => call(`/api/admin/addons/${id}/status`, { status }),
  deleteAddon: (id) => call(`/api/admin/addons/${id}/delete`, {}),
};

/* ===================== MODE CONTOH (tanpa backend) ===================== */

const ok = (message) => ({ ok: true, message });
const fail = (message) => ({ ok: false, message });

const MENIT = 60 * 1000;

// Isi tabel diambil dari hotel.sql. Booking 39 dan 40 hanya tambahan agar status "pending" terlihat di desain.
const db = {
  rooms: [
    [5, "Standard", 350000, 2], [6, "Deluxe", 550000, 2], [7, "Suite", 950000, 4],
    [8, "Premium", 1600000, 2], [9, "Exclusive", 2200000, 3], [10, "Presidential", 3500000, 4],
  ].map(([id, type, price, capacity]) => ({ id, type, price, capacity, status: "available" })),

  users: [
    [101, "admin123", "admin", null], [104, "pembeli", "customer", null],
    [105, "samlekom", "customer", null], [106, "asd", "customer", "hahaha@gmail.com"],
  ].map(([id, username, role, email]) => ({ id, username, role, email })),

  addons: [
    [1, "Spa & Wellness", 250000], [2, "Cultural Experience", 725000],
    [3, "Airport Transfer", 200000], [4, "Culinary Journey", 460000],
  ].map(([id, name, price]) => ({ id, name, price, status: "available" })),

  // [id, user, room, checkin, checkout, total, status, bank, va, expiresAt]
  bookings: [
    [23, 101, 7, "2026-11-27", "2026-12-01", 3800000, "cancelled"],
    [25, 104, 7, "2026-11-06", "2026-11-08", 2100000, "cancelled"],
    [26, 105, 7, "2026-11-11", "2026-11-18", 6980000, "cancelled"],
    [27, 105, 5, "2026-11-12", "2026-12-26", 15550000, "cancelled"],
    [28, 101, 7, "2026-11-25", "2026-11-26", 1000000, "cancelled"],
    [29, 101, 6, "2026-11-11", "2026-11-12", 880000, "cancelled"],
    [30, 104, 5, "2026-11-14", "2026-11-18", 1550000, "cancelled"],
    [31, 104, 5, "2026-11-13", "2026-11-18", 1750000, "cancelled"],
    [32, 104, 5, "2026-11-21", "2026-11-27", 2100000, "cancelled"],
    [33, 104, 5, "2026-11-20", "2026-11-27", 2450000, "cancelled"],
    [34, 104, 5, "2026-11-12", "2026-11-21", 3150000, "cancelled"],
    [35, 104, 5, "2026-11-12", "2026-11-21", 3150000, "cancelled"],
    [36, 104, 5, "2026-11-13", "2026-11-28", 5400000, "cancelled"],
    [37, 104, 6, "2026-11-26", "2026-12-05", 4950000, "cancelled"],
    [38, 106, 6, "2026-11-21", "2026-11-23", 1350000, "paid", "BCA", "8277012345678901", null],
    [39, 105, 8, "2026-12-03", "2026-12-06", 4800000, "pending", "MANDIRI", "8890098765432109", Date.now() + 100 * MENIT],
    [40, 104, 6, "2026-12-10", "2026-12-12", 1100000, "pending", "BNI", "8810011223344556", Date.now() + 25 * MENIT],
  ].map(([id, userId, roomId, checkIn, checkOut, total, status, bank = null, vaNumber = null, expiresAt = null]) => ({
    id, userId, roomId, checkIn, checkOut, total, status, guests: 1, bank, vaNumber, expiresAt,
  })),

  // booking_addons: [id_booking, id_addon]
  bookingAddons: [[38, 1], [39, 2], [39, 4]],
};

// Meniru backend: booking Pending yang lewat batas bayar otomatis jadi Cancelled.
function sweepExpired() {
  const now = Date.now();
  db.bookings.forEach((b) => {
    if (b.status === "pending" && b.expiresAt && b.expiresAt < now) b.status = "cancelled";
  });
}

function snapshot() {
  sweepExpired();
  const countBy = (list, pick, id) => list.filter((x) => pick(x) === id).length;

  return {
    rooms: db.rooms.map((r) => ({ ...r, bookingCount: countBy(db.bookings, (b) => b.roomId, r.id) })),
    users: db.users.map((u) => ({ ...u, bookingCount: countBy(db.bookings, (b) => b.userId, u.id) })),
    addons: db.addons.map((a) => ({ ...a, usedCount: countBy(db.bookingAddons, ([, x]) => x, a.id) })),
    bookings: [...db.bookings]
      .sort((a, b) => b.id - a.id)
      .map((b) => ({
        id: b.id,
        username: db.users.find((u) => u.id === b.userId)?.username ?? "?",
        room: db.rooms.find((r) => r.id === b.roomId)?.type ?? "?",
        roomId: b.roomId,
        checkIn: b.checkIn,
        checkOut: b.checkOut,
        guests: b.guests,
        total: b.total,
        status: b.status,
        bank: b.bank,
        vaNumber: b.vaNumber,
        expiresAt: b.expiresAt,
        addons: db.bookingAddons
          .filter(([bid]) => bid === b.id)
          .map(([, aid]) => db.addons.find((a) => a.id === aid)?.name)
          .filter(Boolean),
      })),
  };
}

let nextId = { room: 11, addon: 5 };

const mock = {
  async getData() { return { ok: true, data: snapshot() }; },

  async addRoom({ type, price, capacity }) {
    if (!type || price <= 0 || capacity < 1) return fail("Room data is not valid.");
    db.rooms.push({ id: nextId.room++, type, price, capacity, status: "available" });
    return ok("Room added.");
  },
  async setRoomStatus(id, status) {
    const r = db.rooms.find((x) => x.id === id);
    if (!r) return fail("Room not found.");
    r.status = status;
    return ok("Room status updated.");
  },
  async deleteRoom(id) {
    if (db.bookings.some((b) => b.roomId === id)) return fail("This room has booking history. Deactivate it instead.");
    db.rooms = db.rooms.filter((r) => r.id !== id);
    return ok("Room deleted.");
  },
  async deleteUser(id) {
    if (db.bookings.some((b) => b.userId === id)) return fail("This user has booking history and can't be deleted.");
    db.users = db.users.filter((u) => u.id !== id);
    return ok("User deleted.");
  },
  async cancelBooking(id) {
    const b = db.bookings.find((x) => x.id === id);
    if (!b) return fail("Booking not found.");
    if (b.status === "cancelled") return fail("This booking is already cancelled.");
    b.status = "cancelled";
    return ok("Booking cancelled.");
  },
  async addAddon({ name, price }) {
    if (!name || price <= 0) return fail("Add-on data is not valid.");
    db.addons.push({ id: nextId.addon++, name, price, status: "available" });
    return ok("Add-on added.");
  },
  async setAddonStatus(id, status) {
    const a = db.addons.find((x) => x.id === id);
    if (!a) return fail("Add-on not found.");
    a.status = status;
    return ok("Add-on status updated.");
  },
  async deleteAddon(id) {
    if (db.bookingAddons.some(([, a]) => a === id)) return fail("This add-on is used in a booking. Deactivate it instead.");
    db.addons = db.addons.filter((a) => a.id !== id);
    return ok("Add-on deleted.");
  },
};

export const adminApi = USE_MOCK ? mock : real;

/* ===================== KONTRAK API FLASK (untuk tahap berikutnya) =====================
   Semua hanya untuk role admin (401 kalau belum login, 403 kalau bukan admin). Status diterjemahkan
   seperti STATUS_API: menunggu->pending, lunas->paid, batal->cancelled; Tersedia->available.

   Sebelum membaca atau menghitung ketersediaan (GET /api/admin/data, /api/rooms/availability, dan saat
   membuat booking), backend menjalankan satu query:
     UPDATE bookings SET status = 'batal'
     WHERE LOWER(status) = 'menunggu' AND expires_at < UTC_TIMESTAMP()
   supaya booking Pending yang lewat 2 jam otomatis Cancelled dan kamarnya bebas lagi.

   GET  /api/admin/data                -> { rooms, users, bookings, addons }
        rooms:    { id, type, price, capacity, status, bookingCount }        (1 baris = 1 kamar fisik)
        users:    { id, username, email, role, bookingCount }
        bookings: { id, username, room (tipe), roomId (id_room), checkIn, checkOut, guests, total, status,
                    bank, vaNumber, expiresAt (ms UTC, null kalau tidak ada), addons: [nama add-on] }
        addons:   { id, name, price, status, usedCount }
   POST /api/admin/rooms               { type, price, capacity }  (type boleh sama dengan kamar lain)
   POST /api/admin/rooms/<id>/status   { status: "available" | "unavailable" }
   POST /api/admin/rooms/<id>/delete   (ditolak kalau ada riwayat booking)
   POST /api/admin/users/<id>/delete   (ditolak kalau akun sendiri atau punya booking)
   POST /api/admin/bookings/<id>/cancel (Pending maupun Paid; admin tidak mengonfirmasi pembayaran)
   POST /api/admin/addons              { name, price }
   POST /api/admin/addons/<id>/status  { status }
   POST /api/admin/addons/<id>/delete  (ditolak kalau sudah dipakai di booking_addons)
   Balasan sukses: { message }. Balasan gagal: { error } dengan kode 400/403/404.
================================================================================== */
