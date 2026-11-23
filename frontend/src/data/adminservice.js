// Semua pemanggilan data untuk halaman admin ada di sini. Semuanya memakai
// endpoint Flask /api/admin/... (hanya untuk role admin: 401 kalau belum login,
// 403 kalau bukan admin). Booking "pending" yang lewat batas bayar otomatis
// menjadi "cancelled" di server sebelum data dikirim.
//
//   GET  /api/admin/data                 -> { rooms, users, bookings, addons }
//   POST /api/admin/rooms                { type, price, capacity }
//   POST /api/admin/rooms/<id>/status    { status: "available" | "unavailable" }
//   POST /api/admin/rooms/<id>/delete    (ditolak kalau ada riwayat booking)
//   POST /api/admin/users/<id>/delete    (ditolak kalau akun sendiri atau punya booking)
//   POST /api/admin/bookings/<id>/cancel (pending maupun paid)
//   POST /api/admin/addons               { name, price }
//   POST /api/admin/addons/<id>/status   { status }
//   POST /api/admin/addons/<id>/delete   (ditolak kalau sudah dipakai di booking)
//   Sukses: { message }. Gagal: { error } dengan kode 400/401/403/404.
import { request } from "../api.js";

async function call(url, body) {
  const res = await request(url, {
    method: body === undefined ? "GET" : "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) return { ok: false, message: res.error || "Something went wrong." };
  return { ok: true, message: res.message || "Done.", ...res };
}

export const adminApi = {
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
