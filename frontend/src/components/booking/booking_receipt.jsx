import { useEffect } from "react";
import BookingSummary from "./booking_sum.jsx";
import { withRoomLook, nightsBetween, formatDateTime } from "../../data/bookingservice.js";
import { useAuth } from "../../data/authcontext.jsx";
import "./booking.css";

const STATUS_LABEL = { pending: "Waiting payment", paid: "Paid", cancelled: "Cancelled" };

// booking di sini sudah termasuk status yang sudah dihitung ulang (pending yang
// kedaluwarsa tampil sebagai "cancelled"), dikirim dari my_bookings.jsx.
function BookingReceiptModal({ booking, onClose }) {
  const { user } = useAuth();

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const nights = nightsBetween(booking.checkIn, booking.checkOut);

  // Support both legacy single-room and new multi-room bookings
  let roomDetails = [];
  if (booking.rooms && booking.rooms.length > 0) {
    roomDetails = booking.rooms.map(r => ({
      name: r.type,
      qty: r.qty,
      price: r.pricePerNight,
      capacity: r.capacity,
      subtotal: r.pricePerNight * r.qty * nights,
    }));
  } else if (booking.roomId) {
    // Legacy format
    const room = withRoomLook({ name: booking.roomId, price: booking.roomPricePerNight });
    roomDetails = [{
      name: room.name,
      qty: 1,
      price: room.price,
      capacity: room.capacity,
      subtotal: room.price * nights,
    }];
  }

  const roomTotal = roomDetails.reduce((sum, r) => sum + r.subtotal, 0);
  const addonTotal = booking.addons.reduce((sum, a) => sum + a.price, 0);

  const summary = {
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: booking.guests,
    roomDetails,
    addons: booking.addons,
    nights,
    roomTotal,
    addonTotal,
    total: booking.total, // jumlah yang sebenarnya tersimpan, bukan hasil hitung ulang
  };

  return (
    <div
      className="bk-receipt-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="bk-receipt-modal" role="dialog" aria-modal="true" aria-labelledby="bk-receipt-title">
        <button type="button" className="bk-receipt-close" onClick={onClose} aria-label="Close receipt">
          ×
        </button>

        <div className="bk-receipt-head">
          <div>
            <small>Booking ref</small>
            <strong id="bk-receipt-title">{booking.ref}</strong>
          </div>
          <span className={`mb-badge mb-badge--${booking.status}`}>
            {STATUS_LABEL[booking.status] || booking.status}
          </span>
        </div>

        {user && (
          <div className="bk-receipt-guest">
            <small>Guest</small>
            <span>{user.username}</span>
          </div>
        )}

        {booking.createdAt && (
            <div className="bk-receipt-guest">
                <small>Booked on</small>
                <span>{formatDateTime(booking.createdAt)}</span>
            </div>
        )}

        <BookingSummary summary={summary} />

        {booking.bank && (
          <div className="bk-receipt-payment">
            <small>Payment method</small>
            <span>Bank transfer · {booking.bank}</span>
            <span className="bk-receipt-va">VA {booking.vaNumber}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default BookingReceiptModal;