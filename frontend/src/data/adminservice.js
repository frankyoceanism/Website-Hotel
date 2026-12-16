import { request } from "../api.js";

function adminErrorId(message) {
    if (!message) return "Ada yang nggak beres.";
    return message;
}

async function call(url, body, method) {
  const res = await request(url, {
    method: method || (body === undefined ? "GET" : "POST"),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) return { ok: false, message: adminErrorId(res.error) };
  return { ...res, ok: true, message: res.message || "Beres." };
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
  updateUserRole: (id, role) => call(`/api/admin/users/${id}/role`, { role }, "PUT"),
  cancelBooking: (id) => call(`/api/admin/bookings/${id}/cancel`, {}),
  verifyBooking: (id) => call(`/api/admin/bookings/${id}/verify`, {}),
  rejectBooking: (id) => call(`/api/admin/bookings/${id}/reject`, {}),
  setBookingVisibility: (id, visible) => call(`/api/admin/bookings/${id}/visibility`, { visible }),
  async getAdminReviews(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const r = await call(`/api/admin/reviews${qs ? `?${qs}` : ""}`);
    if (!r.ok) return r;
    return { ok: true, reviews: r.reviews, pagination: r.pagination, counts: r.counts };
  },
  addAddon: (b) => call("/api/admin/addons", b),
  setAddonStatus: (id, status) => call(`/api/admin/addons/${id}/status`, { status }),
  deleteAddon: (id) => call(`/api/admin/addons/${id}/delete`, {}),
};