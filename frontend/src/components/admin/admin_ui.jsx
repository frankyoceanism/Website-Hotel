/* eslint-disable react-refresh/only-export-components */
import { Fragment, useEffect, useState } from "react";

// Kode booking sama dengan yang dilihat tamu dan dibuat backend: id 38 -> BK0038
export const bookingRef = (id) => `BK${String(id).padStart(4, "0")}`;

export const rupiah = (n) => "Rp " + Number(n).toLocaleString("id-ID");

function parse(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function nights(a, b) {
  return Math.round((parse(b) - parse(a)) / 86400000);
}

export function formatRange(a, b) {
  const x = parse(a);
  const y = parse(b);
  const fmt = (dt, opt) => dt.toLocaleDateString("id-ID", opt);
  const withYear = { day: "numeric", month: "short", year: "numeric" };

  if (x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear()) {
    return `${x.getDate()}–${fmt(y, withYear)}`;
  }
  return `${fmt(x, { day: "numeric", month: "short" })} – ${fmt(y, withYear)}`;
}

// Sisa waktu bayar untuk booking Pending (expiresAt dalam milidetik)
export function remaining(expiresAt, now) {
  const ms = expiresAt - now;
  if (ms <= 0) return "segera habis…";
  const m = Math.ceil(ms / 60000);
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} jam ${m % 60} menit lagi` : `${m} menit lagi`;
}

function useNow(ms) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

const LABEL = {
  paid: "Dibayar", pending: "Tertunda", cancelled: "Dibatalkan",
  pending_verification: "Menunggu Verifikasi",
  available: "Tersedia", unavailable: "Tidak Tersedia",
  admin: "Admin", customer: "Pelanggan", owner: "Owner",
  visible: "Tampil", hidden: "Tersembunyi",
};

export function Badge({ kind }) {
  return <span className={`adm-badge adm-badge--${kind}`}>{LABEL[kind] || kind}</span>;
}

export function PageHead({ eyebrow, title, subtitle, children }) {
  return (
    <div className="adm-head">
      <div>
        <p className="adm-eyebrow">{eyebrow}</p>
        <h1 className="adm-title">{title}</h1>
        {subtitle && <p className="adm-sub">{subtitle}</p>}
      </div>
      {children && <div className="adm-head__actions">{children}</div>}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="adm-overlay" onMouseDown={onClose}>
      <div
        className="adm-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h3 className="adm-modal__title">{title}</h3>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel, danger, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="adm-modal__text">{message}</p>
      <div className="adm-modal__actions">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={onCancel}>Batal</button>
        <button
          type="button"
          className={`adm-btn ${danger ? "adm-btn--danger" : "adm-btn--primary"}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`adm-toast adm-toast--${toast.type}`} role="status">
      {toast.text}
    </div>
  );
}

export function formatDate(ms) {
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

// Klik ID booking untuk membuka rincian (tamu, pembayaran, add-on, kamar yang terpilih otomatis)
export function BookingsTable({ rows, onCancel, onVerify, onReject, onToggleVisibility }) {
  const [openId, setOpenId] = useState(null);
  const [verifyModal, setVerifyModal] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const now = useNow(30000);
  const actionCols = (onCancel || onVerify || onReject) ? 1 : 0;
  const cols = 7 + actionCols; // 7 base columns + optional action column

  const openVerifyModal = (booking) => setVerifyModal(booking);
  const closeVerifyModal = () => setVerifyModal(null);
  const openRejectModal = (booking) => setRejectModal(booking);
  const closeRejectModal = () => setRejectModal(null);

  const handleVerify = async (booking) => {
    try {
      await onVerify(booking.id);
      closeVerifyModal();
    } catch (e) {
      console.error("Verify failed:", e);
    }
  };

  const handleReject = async (booking) => {
    try {
      await onReject(booking.id);
      closeRejectModal();
    } catch (e) {
      console.error("Reject failed:", e);
    }
  };

  const handleToggleVisibility = async (booking) => {
    try {
      await onToggleVisibility(booking.id, !booking.visible);
    } catch (e) {
      console.error("Toggle visibility failed:", e);
    }
  };

  return (
    <div className="adm-table-wrap">
      <table className="adm-table">
        <thead>
          <tr>
            <th>ID Booking</th>
            <th>Nama Pengguna</th>
            <th>Kamar</th>
            <th>Tanggal</th>
            <th>Total</th>
            <th>Status</th>
            <th>Tampil</th>
            {actionCols && <th className="adm-right">Aksi</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => {
            const open = openId === b.id;
            const isPendingVerification = b.status === "pending_verification";
            return (
              <Fragment key={b.id}>
                <tr>
                  <td>
                    <button
                      type="button"
                      className="adm-expand"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : b.id)}
                    >
                      {bookingRef(b.id)}
                      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" className={open ? "is-open" : ""}>
                        <path d="M2 4l4 4 4-4" />
                      </svg>
                    </button>
                  </td>
                  <td className="adm-strong">{b.username}</td>
                  <td>{b.room}</td>
                  <td>
                    {formatRange(b.checkIn, b.checkOut)}
                    <span className="adm-muted"> · {nights(b.checkIn, b.checkOut)} malam</span>
                  </td>
                  <td className="adm-strong">{rupiah(b.total)}</td>
                  <td>
                    <Badge kind={b.status} />
                    {b.status === "pending" && b.expiresAt && (
                      <span className="adm-muted adm-left">{remaining(b.expiresAt, now)}</span>
                    )}
                  </td>
                  <td>
                    <Badge kind={b.visible ? "visible" : "hidden"} />
                    {onToggleVisibility && (
                      <button
                        type="button"
                        className="adm-link"
                        onClick={() => handleToggleVisibility(b)}
                        title={b.visible ? "Sembunyikan booking" : "Tampilkan booking"}
                      >
                        {b.visible ? "Sembunyikan" : "Tampilkan"}
                      </button>
                    )}
                  </td>
                  {actionCols && (
                    <td className="adm-right">
                      {b.status !== "cancelled" && b.status !== "paid" && !isPendingVerification && onCancel && (
                        <button type="button" className="adm-link adm-link--danger" onClick={() => onCancel(b)}>
                          Batalkan
                        </button>
                      )}
                      {isPendingVerification && onVerify && (
                        <button type="button" className="adm-link" onClick={() => openVerifyModal(b)}>
                          Verifikasi
                        </button>
                      )}
                      {isPendingVerification && onReject && (
                        <button type="button" className="adm-link adm-link--danger" onClick={() => openRejectModal(b)}>
                          Tolak
                        </button>
                      )}
                    </td>
                  )}
                </tr>

                {open && (
                  <tr className="adm-detail-row">
                    <td colSpan={cols}>
                      <div className="adm-detail">
                        <div><span>Tamu</span>{b.guests}</div>
                        <div><span>Pembayaran</span>{b.bank ? `${b.bank} · ${b.vaNumber}` : "—"}</div>
                        <div><span>Add-on</span>{b.addons.length ? b.addons.join(", ") : "Nggak ada"}</div>
                        <div><span>Dibuat</span>{formatDate(b.createdAt)}</div>
                        {b.confirmedAt && <div><span>User konfirmasi</span>{formatDate(b.confirmedAt)}</div>}
                        {b.verifiedAt && <div><span>Diverifikasi</span>{formatDate(b.verifiedAt)}</div>}
                      </div>
                    </td>
                  </tr>
                )}

                {verifyModal && verifyModal.id === b.id && (
                  <ConfirmDialog
                    title="Verifikasi Pembayaran"
                    message={`Yakin ingin memverifikasi booking ${bookingRef(b.id)} dari ${b.username}? Status akan berubah ke Lunas.`}
                    confirmLabel="Verifikasi"
                    danger={false}
                    onConfirm={() => handleVerify(verifyModal)}
                    onCancel={closeVerifyModal}
                  />
                )}

                {rejectModal && rejectModal.id === b.id && (
                  <ConfirmDialog
                    title="Tolak Pembayaran"
                    message={`Yakin ingin menolak booking ${bookingRef(b.id)} dari ${b.username}? Status akan berubah ke Dibatalkan dan inventaris dilepas.`}
                    confirmLabel="Tolak"
                    danger={true}
                    onConfirm={() => handleReject(rejectModal)}
                    onCancel={closeRejectModal}
                  />
                )}
              </Fragment>
            );
          })}
          {rows.length === 0 && (
            <tr><td className="adm-empty" colSpan={cols}>Nggak ada booking yang ketemu.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
