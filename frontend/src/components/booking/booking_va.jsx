import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  payBooking,
  cancelBooking,
  payLater,
  formatNum,
  formatCountdown,
  roomLabel,
} from "../../data/bookingservice.js";
import { indonesianExplanation } from "../../data/errorMessages.js";

function VirtualAccountStep({ booking, onRestart }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState(booking.status);
  const [left, setLeft] = useState(() => Math.max(0, booking.expiresAt - Date.now()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Satu timer per detik; sisa waktu dihitung dari expiresAt (aman saat refresh)
  useEffect(() => {
    if (status !== "pending") return;
    const t = setInterval(() => setLeft(Math.max(0, booking.expiresAt - Date.now())), 1000);
    return () => clearInterval(t);
  }, [status, booking.expiresAt]);

  const expired = status === "pending" && left <= 0;
  const paid = status === "paid";
  const pendingVerification = status === "pending_verification";

  const handleSubmit = async () => {
    setBusy(true);
    setError("");
    try {
      await payBooking(booking.ref);
      setStatus("pending_verification");
    } catch (e) {
      setError(e.message);
      if (e.status === 409) setLeft(0); // server bilang sudah kedaluwarsa / dibatalkan
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm("Cancel this booking?")) return;
    setError("");
    try {
      await cancelBooking(booking.ref);
      navigate("/");
    } catch (e) {
      setError(e.message);
    }
  };

  const handlePayLater = () => {
    payLater();
    navigate("/my-bookings");
  };

  let heading;
  if (paid) heading = "Payment received";
  else if (pendingVerification) heading = "Waiting verification";
  else if (expired) heading = "Booking expired";
  else heading = "Waiting payment";

  // Build room display string for multi-room bookings
  const roomDisplay = booking.rooms && booking.rooms.length > 0
    ? booking.rooms.map(r => `${r.qty} × ${roomLabel({ name: r.type, category: "" })}`).join(", ")
    : (booking.roomId ? roomLabel({ name: booking.roomId, category: "" }) : "—");

  return (
    <section className="bk-pay">
      <div className="bk-card">
        <div className="bk-va__ref">
          <small>Booking ref</small>
          <strong>{booking.ref}</strong>
        </div>

        <div className="bk-va__status">
          <h4 className="bk-sum__sub">{heading}</h4>
          {!paid && !pendingVerification && !expired && <span className="bk-va__timer">Pay within {formatCountdown(left)}</span>}
          {pendingVerification && <span className="bk-va__timer">Admin akan memverifikasi pembayaran Anda</span>}
        </div>

        <div className={`bk-vabox${expired ? " is-expired" : ""}`}>
          <small>Bank transfer · {booking.bank}</small>
          <p className="bk-va__label">Virtual account number</p>
          <p className="bk-va__number">{booking.vaNumber}</p>
          <div className="bk-sum__row">
            <span>Rooms</span>
            <span>{roomDisplay}</span>
          </div>
          <div className="bk-sum__row">
            <span>{paid ? "Amount paid" : "Amount due"}</span>
            <span>{formatNum(booking.total)} IDR</span>
          </div>
        </div>

        {paid ? (
          <p className="bk-note">Makasih ya! Booking kamu udah dikonfirmasi.</p>
        ) : pendingVerification ? (
          <p className="bk-note">
            Terima kasih sudah transfer! Pembayaran Anda sedang diverifikasi admin.
            Status akan berubah ke <strong>Lunas</strong> setelah admin memverifikasi.
          </p>
        ) : expired ? (
          <p className="bk-note">Waktu bayarnya udah habis nih. Bikin booking baru aja kalau mau pesan lagi.</p>
        ) : (
          <p className="bk-note">
            Buka aplikasi bank kamu, pilih Transfer &gt; Virtual Account, terus masukin nomor di atas ya.
            Ini cuma simulasi — klik Submit buat nandain pembayaran udah diterima.
          </p>
        )}

        {error && (
          <p className="bk-error" role="alert">
            {error}
            <span className="bk-error__id">{indonesianExplanation(error)}</span>
          </p>
        )}

        <div className="bk-actions">
          {paid && (
            <button type="button" className="bk-btn bk-btn--wide" onClick={() => navigate("/my-bookings")}>
              View my bookings
            </button>
          )}
          {pendingVerification && (
            <button type="button" className="bk-btn bk-btn--tan bk-btn--wide" onClick={() => navigate("/my-bookings")}>
              Kembali ke booking saya
            </button>
          )}
          {expired && (
            <>
              <button type="button" className="bk-btn" onClick={onRestart}>New booking</button>
              <button type="button" className="bk-btn bk-btn--tan" onClick={() => navigate("/")}>Back to overview</button>
            </>
          )}
          {!paid && !pendingVerification && !expired && (
            <>
              <button type="button" className="bk-btn" disabled={busy} onClick={handleSubmit}>Submit</button>
              <button type="button" className="bk-btn bk-btn--danger" onClick={handleCancel}>Cancel</button>
              <button type="button" className="bk-btn bk-btn--tan bk-btn--wide" onClick={handlePayLater}>Pay later</button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default VirtualAccountStep;