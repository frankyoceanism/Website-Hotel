import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../data/authcontext.jsx";
import { adminApi } from "../../data/adminservice.js";
import { ConfirmDialog, Toast, bookingRef } from "./admin_ui.jsx";
import Dashboard from "./admin_dashboard.jsx";
import AdminBookings from "./admin_bookings.jsx";
import AdminRooms from "./admin_rooms.jsx";
import AdminUsers from "./admin_users.jsx";
import AdminAddons from "./admin_addons.jsx";
import AdminRatings from "./admin_ratings.jsx";
import "./admin.css";

// section: "dashboard" | "bookings" | "rooms" | "users" | "addons" | "ratings" (dari rute /admin/:section)
function AdminPanel({ section }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(async () => {
    const res = await adminApi.getData();
    if (res.ok) {
      setData(res.data);
      setLoadError("");
    } else {
      setLoadError(res.message);
    }
  }, []);

  // Muat data pertama kali. setState dipanggil di dalam .then (bukan langsung di efek).
  useEffect(() => {
    let batal = false;
    adminApi.getData().then((res) => {
      if (batal) return;
      if (res.ok) {
        setData(res.data);
        setLoadError("");
      } else {
        setLoadError(res.message);
      }
    });
    return () => {
      batal = true;
    };
  }, []);

  // Pesan hilang sendiri setelah beberapa detik
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Jalankan satu aksi admin, tampilkan pesan, lalu muat ulang data. Mengembalikan true kalau berhasil.
  const run = useCallback(
    async (action) => {
      const res = await action();
      setToast({ type: res.ok ? "ok" : "error", text: res.message });
      if (res.ok) await load();
      return res.ok;
    },
    [load]
  );

  const goTo = (name) => navigate(name === "dashboard" ? "/admin" : `/admin/${name}`);

  const askConfirm = (opts) => setConfirm(opts);

  const askCancel = (b) =>
    askConfirm(
      b.status === "paid"
        ? {
            title: `Batalkan booking yang udah dibayar ${bookingRef(b.id)}?`,
            message: `Booking milik ${b.username} udah dibayar. Batalkannya juga bakal kurangi pendapatan. Tetap batalkan?`,
            confirmLabel: "Ya, batalkan booking",
            danger: true,
            onConfirm: () => run(() => adminApi.cancelBooking(b.id)),
          }
        : {
            title: `Batalkan ${bookingRef(b.id)}?`,
            message: `Booking ${b.room} milik ${b.username} bakal ditandai dibatalkan.`,
            confirmLabel: "Batalkan booking",
            danger: true,
            onConfirm: () => run(() => adminApi.cancelBooking(b.id)),
          }
    );

  const askVerify = (b) =>
    askConfirm(
      b.status === "pending_verification"
        ? {
            title: `Verifikasi booking ${bookingRef(b.id)}?`,
            message: `Booking ${b.room} milik ${b.username} sudah dikonfirmasi transfer. Verifikasi akan mengubah status ke Lunas.`,
            confirmLabel: "Ya, verifikasi",
            danger: false,
            onConfirm: () => run(() => adminApi.verifyBooking(b.id)),
          }
        : {
            title: "Tidak bisa verifikasi",
            message: `Booking ${bookingRef(b.id)} tidak dalam status Menunggu Verifikasi.`,
            confirmLabel: "Oke",
            danger: false,
            onConfirm: () => {},
          }
    );

  const askReject = (b) =>
    askConfirm(
      b.status === "pending_verification"
        ? {
            title: `Tolak pembayaran ${bookingRef(b.id)}?`,
            message: `Booking ${b.room} milik ${b.username} akan ditolak. Status berubah ke Dibatalkan dan inventaris dilepas.`,
            confirmLabel: "Ya, tolak",
            danger: true,
            onConfirm: () => run(() => adminApi.rejectBooking(b.id)),
          }
        : {
            title: "Tidak bisa tolak",
            message: `Booking ${bookingRef(b.id)} tidak dalam status Menunggu Verifikasi.`,
            confirmLabel: "Oke",
            danger: false,
            onConfirm: () => {},
          }
    );

  const shared = { data, run, askConfirm, askCancel, askVerify, askReject, goTo, me: user.username, meId: user.id, meRole: user.role };

  return (
    <div className="adm">
      <main className="adm-main">
        {!data && !loadError && <p className="adm-state">Loading…</p>}

        {loadError && (
          <div className="adm-state">
            <p>{loadError}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={load}>Coba lagi</button>
          </div>
        )}

        {data && section === "dashboard" && <Dashboard {...shared} />}
        {data && section === "bookings" && <AdminBookings {...shared} />}
        {data && section === "rooms" && <AdminRooms {...shared} />}
        {data && section === "users" && <AdminUsers {...shared} />}
        {data && section === "addons" && <AdminAddons {...shared} />}
        {section === "ratings" && <AdminRatings />}
      </main>

      {confirm && (
        <ConfirmDialog
          {...confirm}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const go = confirm.onConfirm;
            setConfirm(null);
            go();
          }}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}

export default AdminPanel;
