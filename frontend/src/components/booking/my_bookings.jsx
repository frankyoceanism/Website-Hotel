import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../../api.js";
import {
  listBookings,
  payBooking,
  cancelBooking,
  getEligibleBookings,
  formatNum,
  formatCountdown,
  formatDateParts,
  nightsBetween,
  withRoomLook,
  roomLabel,
} from "../../data/bookingservice.js";
import { indonesianExplanation } from "../../data/errorMessages.js";
import BookingReceiptModal from "./booking_receipt.jsx";
import ReviewForm from "../../components/guest-reviews/ReviewForm.jsx";
import "./booking.css";
import "../../components/guest-reviews/GuestReviews.css";

const STATUS_LABEL = {
  pending: "Waiting payment",
  pending_verification: "Waiting verification",
  paid: "Paid",
  cancelled: "Cancelled"
};

// Satu detik sekali untuk hitung mundur booking yang menunggu bayar
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function BookingCard({ b, now, busy, onPay, onCancel, reviewStatus, onWriteReview, onEditReview, onDeleteReview }) {
  const [showReceipt, setShowReceipt] = useState(false);
  const left = b.expiresAt ? Math.max(0, b.expiresAt - now) : null;
  const expired = b.status === "pending" && left !== null && left <= 0;
  const status = expired ? "cancelled" : b.status;
  const ci = formatDateParts(b.checkIn);
  const co = formatDateParts(b.checkOut);
  const nights = nightsBetween(b.checkIn, b.checkOut);
  const room = withRoomLook({ name: b.roomId });

  const isCompletedPaid = status === "paid";
  const canReview = isCompletedPaid && (reviewStatus === "eligible" || reviewStatus === "reviewed");
  const isPendingVerification = status === "pending_verification";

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
          <p className="bk-note">Bayar dalam {formatCountdown(left ?? 0)} ya. Klik Pay buat bayar booking, atau Cancel kalau mau ganti rencana.</p>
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

      {isPendingVerification && (
        <div className="bk-vabox">
          <small>Bank transfer · {b.bank}</small>
          <p className="bk-va__label">Virtual account number</p>
          <p className="bk-va__number">{b.vaNumber}</p>
          <p className="bk-note">Terima kasih sudah transfer! Pembayaran Anda sedang diverifikasi admin. Status akan berubah ke <strong>Lunas</strong> setelah diverifikasi.</p>
        </div>
      )}

      {status === "paid" && (
        <p className="bk-note">Makasih ya! Booking kamu udah dikonfirmasi. Kalau mau ubah atau batalin, hubungi hotel langsung aja.</p>
      )}

      {canReview && (
        <div className="mb-review-section">
          {reviewStatus === "reviewed" ? (
            <div className="mb-review-status mb-review-status--reviewed">
              <span className="mb-review-icon">✓</span>
              <span>Sudah Direview</span>
              <div className="mb-review-actions">
                <button type="button" className="bk-btn bk-btn--outline mb-review-btn" onClick={() => onEditReview(b.ref)}>
                  Edit Review
                </button>
                <button type="button" className="bk-btn bk-btn--outline mb-review-btn mb-review-btn--danger" onClick={() => onDeleteReview(b.ref)}>
                  Delete Review
                </button>
              </div>
            </div>
          ) : (
            <div className="mb-review-status mb-review-status--eligible">
              <span className="mb-review-icon">✎</span>
              <span>Belum Direview</span>
              <button type="button" className="bk-btn bk-btn--primary mb-review-btn" onClick={() => onWriteReview(b.ref)}>
                Write Review
              </button>
            </div>
          )}
        </div>
      )}

      {showReceipt && (
        <BookingReceiptModal booking={{ ...b, status }} onClose={() => setShowReceipt(false)} />
      )}
    </article>
  );
}

function MyBookings() {
  const [bookings, setBookings] = useState(null);
  const [eligibleBookings, setEligibleBookings] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewModal, setReviewModal] = useState({ isOpen: false, bookingRef: null, isEditing: false, initialData: null });
  const now = useNow();

  const loadBookings = useCallback(async () => {
    try {
      const list = await listBookings();
      setBookings(list);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);

  const loadEligibleBookings = useCallback(async () => {
    try {
      const list = await getEligibleBookings();
      const map = {};
      list.forEach((item) => {
        map[item.ref] = {
          status: item.hasReview ? "reviewed" : "eligible",
          review: item.hasReview ? item.review : null,
          bookingId: item.bookingId,
        };
      });
      setEligibleBookings(map);
    } catch (e) {
      console.warn("Failed to load eligible bookings:", e.message);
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

  useEffect(() => {
    loadEligibleBookings();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadEligibleBookings]);

  const act = async (fn, ref) => {
    setBusy(true);
    setError("");
    try {
      await fn(ref);
    } catch (e) {
      setError(e.message);
    } finally {
      await loadBookings();
      loadEligibleBookings();
      setBusy(false);
    }
  };

  const handleCancel = (ref) => {
    if (window.confirm("Cancel this booking?")) act(cancelBooking, ref);
  };

  const handleWriteReview = (bookingRef) => {
    const eligible = eligibleBookings[bookingRef];
    setReviewModal({ isOpen: true, bookingRef, bookingId: eligible?.bookingId, isEditing: false, initialData: null });
  };

  const handleEditReview = (bookingRef) => {
    const eligible = eligibleBookings[bookingRef];
    setReviewModal({
      isOpen: true,
      bookingRef,
      bookingId: eligible?.bookingId,
      isEditing: true,
      initialData: eligible?.review || null,
    });
  };

  const handleDeleteReview = async (bookingRef) => {
    if (!window.confirm("Are you sure you want to delete this review? You can write a new one afterwards.")) return;
    const eligible = eligibleBookings[bookingRef];
    if (!eligible?.review?.id) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteReview(eligible.review.id);
      loadBookings();
      loadEligibleBookings();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (payload) => {
    setBusy(true);
    setError("");
    try {
      if (reviewModal.isEditing) {
        const eligible = eligibleBookings[reviewModal.bookingRef];
        await api.updateReview(eligible.review.id, payload);
      } else {
        await api.createReview(payload);
      }
      setReviewModal({ isOpen: false, bookingRef: null, isEditing: false, initialData: null });
      await loadBookings();
      loadEligibleBookings();
    } catch (e) {
      setError(e.message);
      throw e; // Re-throw so the modal can show the error
    } finally {
      setBusy(false);
    }
  };

  const handleReviewClose = () => {
    setReviewModal({ isOpen: false, bookingRef: null, isEditing: false, initialData: null });
  };

  const getReviewStatus = (bookingRef) => {
    const eligible = eligibleBookings[bookingRef];
    if (!eligible) return "not-eligible";
    return eligible.status; // "eligible" or "reviewed"
  };

  return (
    <main className="bk">
      <div className="bk-inner mb-wrap">
        <h2 className="bk-title">Your bookings</h2>

        {error && (
          <p className="bk-error" role="alert">
            {error}
            <span className="bk-error__id">{indonesianExplanation(error)}</span>
          </p>
        )}

        {!bookings && !error && <p className="bk-note">Loading…</p>}

        {bookings && bookings.length === 0 && (
          <p className="bk-note">
            Kamu belum punya booking nih. <Link to="/bookings">Bikin reservasi</Link>
          </p>
        )}

        {bookings &&
          bookings.map((b) => (
            <BookingCard
              key={b.ref}
              b={b}
              now={now}
              busy={busy}
              onPay={(ref) => act(payBooking, ref)}
              onCancel={handleCancel}
              reviewStatus={getReviewStatus(b.ref)}
              onWriteReview={handleWriteReview}
              onEditReview={handleEditReview}
              onDeleteReview={handleDeleteReview}
            />
          ))}

        <ReviewForm
          isOpen={reviewModal.isOpen}
          onClose={handleReviewClose}
          onSubmit={handleReviewSubmit}
          initialData={reviewModal.initialData}
          bookingRef={reviewModal.bookingRef}
          bookingId={reviewModal.bookingId}
          loading={busy}
        />
      </div>
    </main>
  );
}

export default MyBookings;