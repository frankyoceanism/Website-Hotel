// =====================================================================
// bookingservice.js
// Semua data booking diambil dari / dikirim ke backend Flask (/api/...).
// Harga, ketersediaan, nomor VA, dan batas waktu bayar dihitung di server;
// frontend tidak pernah mengirim total harga.
// =====================================================================
import { request, api } from "../api.js";
import rooms, { defaultRoomLook } from "./rooms.js";
import experiences, { defaultExperienceLook } from "./experiences.js";

const STORAGE_KEY = "ambaville_current_booking"; // hanya menyimpan ref booking
const json = (body) => JSON.stringify(body);

// Balasan gagal dari server dijadikan Error supaya mudah di-catch di komponen
function unwrap(res) {
  if (!res.ok) {
    const err = new Error(res.error || "Something went wrong. Please try again.");
    err.status = res.status;
    throw err;
  }
  return res;
}

/* ---------- Helper tampilan & tanggal ---------- */

export const formatNum = (n) => Math.round(n).toLocaleString("en-US");

export const roomLabel = (room) =>
  /suite/i.test(room.name) ? room.name : `${room.name} ${room.category === "SUITE" ? "Suite" : "Rooms"}`;

// Tanggal disimpan sebagai teks "YYYY-MM-DD" (cocok dengan Flask/MySQL)
export const toISO = (date) => {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
};

export const parseISO = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const nightsBetween = (checkIn, checkOut) =>
  Math.round((parseISO(checkOut) - parseISO(checkIn)) / 86400000);

export const formatDateTime = (ms) => {
  if (!ms) return "";
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const formatDateParts = (iso) => {
  const d = parseISO(iso);
  return {
    day: String(d.getDate()),
    label: `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`,
  };
};

export const formatCountdown = (ms) => {
  const s = Math.floor(ms / 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

/* ---------- Gabungkan data server dengan tampilan statis ---------- */

// Data dari server (nama, harga, kapasitas) + tampilan (foto, deskripsi, fasilitas)
export function withRoomLook(room) {
  const look = rooms.find((r) => r.name === room.name) || defaultRoomLook;
  return { ...look, ...room };
}

function withExperienceLook(exp) {
  const look = experiences.find((e) => e.title === exp.title) || defaultExperienceLook;
  return { ...look, ...exp, image: exp.image || look.image, description: exp.description || look.description };
}

/* ---------- Data dari server ---------- */

// GET /api/experiences  (hanya yang masih tersedia untuk dipilih)
export async function getExperiences() {
  const res = unwrap(await request("/api/experiences"));
  return res.data.filter((e) => e.available).map(withExperienceLook);
}

// GET /api/room-types -> { Standard: { price, capacity }, ... } untuk halaman Accommodation
export async function getRoomTypes() {
  const res = unwrap(await request("/api/room-types"));
  return Object.fromEntries(res.data.map((r) => [r.name, { price: r.price, capacity: r.capacity }]));
}

// GET /api/rooms/availability?check_in=&check_out=&guests=
// Returns: { name, id, price, capacity, totalStock, availableStock, soldOut, images, description, ... }
export async function searchAvailability({ checkIn, checkOut, guests }) {
  const qs = new URLSearchParams({ check_in: checkIn, check_out: checkOut, guests: String(guests) });
  const res = unwrap(await request(`/api/rooms/availability?${qs}`));
  return res.data.map(withRoomLook);
}

// POST /api/bookings  (server membuat ref, nomor VA, expiresAt, dan menghitung total)
// roomSelections: [{ type: "Standard", qty: 2 }, ...]
export async function createBooking({ checkIn, checkOut, guests, roomSelections, addonIds, bank }) {
  const res = unwrap(
    await request("/api/bookings", {
      method: "POST",
      body: json({ checkIn, checkOut, guests, roomSelections, addonIds, bank }),
    })
  );
  rememberBooking(res.data.ref);
  return res.data;
}

// GET /api/bookings/<ref>
export async function getBooking(ref) {
  return unwrap(await request(`/api/bookings/${encodeURIComponent(ref)}`)).data;
}

// GET /api/bookings  (milik user yang login)
export async function listBookings() {
  return unwrap(await request("/api/bookings")).data;
}

// GET /api/reviews/eligible-bookings
export async function getEligibleBookings() {
  return unwrap(await api.getEligibleBookings()).data;
}

// PATCH /api/bookings/<ref>/pay  (simulasi "sudah transfer")
export async function payBooking(ref) {
  const res = unwrap(await request(`/api/bookings/${encodeURIComponent(ref)}/pay`, { method: "PATCH", body: json({}) }));
  clearCurrentBooking();
  return { ref: res.ref, status: res.status };
}

// PATCH /api/bookings/<ref>/cancel
export async function cancelBooking(ref) {
  const res = unwrap(await request(`/api/bookings/${encodeURIComponent(ref)}/cancel`, { method: "PATCH", body: json({}) }));
  clearCurrentBooking();
  return { ref: res.ref, status: res.status };
}

// Pay Later: booking tetap "pending" di database, cukup dilepas dari sessionStorage.
export function payLater() {
  clearCurrentBooking();
}

/* ---------- Ingat booking yang sedang menunggu bayar (aman saat refresh) ---------- */

function rememberBooking(ref) {
  try {
    sessionStorage.setItem(STORAGE_KEY, ref);
  } catch {
    /* sessionStorage bisa tidak tersedia, abaikan */
  }
}

// Booking pending milik user yang belum kedaluwarsa, atau null
export async function getCurrentBooking() {
  let ref;
  try {
    ref = sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!ref) return null;

  try {
    const booking = await getBooking(ref);
    if (booking.status === "pending" && booking.expiresAt > Date.now()) return booking;
  } catch {
    /* tidak ditemukan / belum login: anggap tidak ada */
  }
  clearCurrentBooking();
  return null;
}

export function clearCurrentBooking() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* abaikan */
  }
}
