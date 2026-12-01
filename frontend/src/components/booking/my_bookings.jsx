import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  listBookings,
  payBooking,
  cancelBooking,
  formatNum,
  formatCountdown,
  formatDateParts,
  nightsBetween,
  withRoomLook,
  roomLabel,
} from "../../data/bookingservice.js";
import BookingReceiptModal from "./booking_receipt.jsx";
import "./booking.css";

const STATUS_LABEL = { pending: "Waiting payment", paid: "Paid", cancelled: "Cancelled" };

// Satu detik sekali untuk hitung mundur booking yang menunggu bayar
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function BookingCard({ b, now, busy, onPay, onCancel }) {
  const [showReceipt, setShowReceipt] = useState(false);
  const left = b.expiresAt ? Math.max(0, b.expiresAt - now) : null;
  const expired = b.status === "pending" && left !== null && left <= 0;
  const status = expired ? "cancelled" : b.status;
  const ci = formatDateParts(b.checkIn);
  const co = formatDateParts(b.checkOut);
  const nights = nightsBetween(b.checkIn, b.checkOut);
  const room = withRoomLook({ name: b.roomId });

  return (
    <article className="bk-card mb-card">
      <div className="mb-card__head">
        <div>
          <small>Booking ref</small>
          <strong>{b.ref}</strong>
        </div>
        <span className={`mb-badge mb-badge--${status}`}>
          {expired ? "Expired" : STATUS_LABEL[status] || status}
        </span>
      </div>

      <div className="mb-grid">
        <div>
          <small>Room</small>
          <span>{roomLabel(room)}</span>
        </div>
        <div>
          <small>Stay</small>
          <span>
            {ci.label} → {co.label} · {nights} {nights === 1 ? "night" : "nights"}
          </span>
        </div>
        <div>
          <small>Guests</small>
          <span>{b.guests}</span>
        </div>
        <div>
          <small>Total</small>
          <span>{formatNum(b.total)} IDR</span>
        </div>
        {b.addons.length > 0 && (
          <div className="mb-grid__full">
            <small>Experiences</small>
            <span>{b.addons.map((a) => a.title).join(", ")}</span>
          </div>
        )}
      </div>

      <button
        type="button"
        className="bk-btn bk-btn--outline mb-receipt-btn"
        onClick={() => setShowReceipt(true)}
      >
        View receipt
      </button>

      {status === "pending" && (
        <div className="bk-vabox">
          <small>Bank transfer · {b.bank}</small>
          <p className="bk-va__label">Virtual account number</p>
          <p className="bk-va__number">{b.vaNumber}</p>
          <p className="bk-note">Pay within {formatCountdown(left ?? 0)}. This is a simulation: press Pay to mark it as received.</p>
          <div className="bk-actions">
            <button type="button" className="bk-btn" disabled={busy} onClick={() => onPay(b.ref)}>
              Pay
            </button>
            <button type="button" className="bk-btn bk-btn--danger" disabled={busy} onClick={() => onCancel(b.ref)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {status === "paid" && (
        <p className="bk-note">Thank you. Your booking is confirmed. To change or cancel it, please contact the hotel.</p>
      )}

      {showReceipt && (
        <BookingReceiptModal booking={{ ...b, status }} onClose={() => setShowReceipt(false)} />
      )}
    </article>
  );
}

function MyBookings() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const now = useNow();

  const load = useCallback(async () => {
    try {
      setBookings(await listBookings());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    let batal = false;
    listBookings()
      .then((list) => !batal && setBookings(list))
      .catch((e) => !batal && setError(e.message));
    return () => {
      batal = true;
    };
  }, []);

  const act = async (fn, ref) => {
    setBusy(true);
    setError("");
    try {
      await fn(ref);
    } catch (e) {
      setError(e.message);
    } finally {
      await load();
      setBusy(false);
    }
  };

  const handleCancel = (ref) => {
    if (window.confirm("Cancel this booking?")) act(cancelBooking, ref);
  };

  return (
    <main className="bk">
      <div className="bk-inner mb-wrap">
        <h2 className="bk-title">Your bookings</h2>

        {error && (
          <p className="bk-error" role="alert">
            {error}
          </p>
        )}

        {!bookings && !error && <p className="bk-note">Loading…</p>}

        {bookings && bookings.length === 0 && (
          <p className="bk-note">
            You have no bookings yet. <Link to="/bookings">Make a reservation</Link>
          </p>
        )}

        {bookings &&
          bookings.map((b) => (
            <BookingCard key={b.ref} b={b} now={now} busy={busy} onPay={(ref) => act(payBooking, ref)} onCancel={handleCancel} />
          ))}
      </div>
    </main>
  );
}

export default MyBookings;