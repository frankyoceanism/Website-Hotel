import { useState, useEffect, useRef } from "react";
import { indonesianExplanation } from "../../data/errorMessages.js";
import "./GuestReviews.css";

const CATEGORIES = [
  { key: "service", label: "Service & Staff", required: true },
  { key: "cleanliness", label: "Cleanliness", required: true },
  { key: "dining", label: "Dining", required: true },
  { key: "amenities", label: "Amenities", required: true },
  { key: "value", label: "Value for Money", required: true },
];

function StarRatingInput({ value, onChange, disabled = false }) {
  const stars = [1, 2, 3, 4, 5];
  const [hoverValue, setHoverValue] = useState(0);

  const displayValue = hoverValue > 0 ? hoverValue : value;

  return (
    <div className="rv-form__stars" role="radiogroup" aria-label="Rating" aria-disabled={disabled}>
      {stars.map((n) => (
        <button
          key={n}
          type="button"
          className={`rv-form__star ${n <= displayValue ? "filled" : ""}`}
          onClick={() => !disabled && onChange(n)}
          onMouseEnter={() => !disabled && setHoverValue(n)}
          onMouseLeave={() => !disabled && setHoverValue(0)}
          disabled={disabled}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          aria-pressed={n <= value}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function ReviewForm({ isOpen, onClose, onSubmit, initialData, bookingId, loading }) {
  const [ratings, setRatings] = useState({});
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [touched, setTouched] = useState({});
  const formRef = useRef(null);
  const focusRef = useRef(null);

  // Initialize form when opened or when initialData changes
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setRatings(initialData.ratings || {});
        setComment(initialData.comment || "");
      } else {
        setRatings({});
        setComment("");
      }
      setError("");
      setTouched({});
      // Focus first input on open
      setTimeout(() => focusRef.current?.focus(), 100);
    }
  }, [isOpen, initialData]);

  // Trap focus in modal
  useEffect(() => {
    if (!isOpen) return;
    const modal = formRef.current;
    if (!modal) return;

    const focusable = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    const handleTab = (e) => {
      if (e.key !== "Tab") return;
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    modal.addEventListener("keydown", handleTab);
    first?.focus();
    return () => modal.removeEventListener("keydown", handleTab);
  }, [isOpen]);

  const handleRatingChange = (catKey, rating) => {
    setRatings((prev) => ({ ...prev, [catKey]: rating }));
    setTouched((prev) => ({ ...prev, [catKey]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validate required categories
    const missing = CATEGORIES.filter((cat) => cat.required && !ratings[cat.key]);
    if (missing.length > 0) {
      setError("Please rate all required categories.");
      missing.forEach((cat) => setTouched((prev) => ({ ...prev, [cat.key]: true })));
      return;
    }

    if (!comment.trim()) {
      setError("Please write a review comment.");
      return;
    }

    try {
      const payload = {
        bookingId: bookingId,
        service: ratings.service,
        cleanliness: ratings.cleanliness,
        dining: ratings.dining,
        amenities: ratings.amenities,
        value: ratings.value,
        comment: comment.trim(),
      };
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || "Failed to submit review.");
    }
  };

  const handleCancel = () => {
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      onClose();
    }
  };

  if (!isOpen) return null;

  const isEditing = !!initialData;

  return (
    <div className="rv-modal-overlay" onClick={handleCancel} role="dialog" aria-modal="true" aria-labelledby="rv-form-title">
      <div className="rv-modal" onClick={(e) => e.stopPropagation()} ref={formRef}>
        <header className="rv-modal__header">
          <h2 id="rv-form-title" className="rv-modal__title">
            {isEditing ? "Edit Your Review" : "Write a Review"}
          </h2>
          <button
            type="button"
            className="rv-modal__close"
            onClick={handleCancel}
            aria-label="Close review form"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <form className="rv-modal__form" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
          <div className="rv-modal__body">
            {error && (
              <div className="rv-modal__error" role="alert">
                {error}
                <span className="err-id-note">{indonesianExplanation(error)}</span>
              </div>
            )}

            <fieldset className="rv-form__fieldset">
              <legend className="rv-form__legend">Rate your stay</legend>
              {CATEGORIES.map((cat) => (
                <div key={cat.key} className="rv-form__category">
                  <div className="rv-form__cat-label">
                    <span>{cat.label}</span>
                    {cat.required && <span className="rv-form__required" aria-hidden="true">*</span>}
                  </div>
                  <StarRatingInput
                    value={ratings[cat.key] || 0}
                    onChange={(r) => handleRatingChange(cat.key, r)}
                    disabled={loading}
                  />
                  {touched[cat.key] && !ratings[cat.key] && cat.required && (
                    <p className="rv-form__error">This rating is required</p>
                  )}
                </div>
              ))}
            </fieldset>

            <div className="rv-form__field">
              <label htmlFor="review-comment" className="rv-form__legend">
                Your review <span className="rv-form__required" aria-hidden="true">*</span>
              </label>
              <textarea
                id="review-comment"
                ref={focusRef}
                className="rv-form__textarea"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, comment: true }))}
                placeholder="Ceritain pengalamanmu menginap di Gloriana..."
                rows={5}
                disabled={loading}
                required
                aria-describedby={touched.comment && !comment.trim() ? "comment-error" : undefined}
              />
              {touched.comment && !comment.trim() && (
                <p id="comment-error" className="rv-form__error">Please write a review comment</p>
              )}
            </div>
          </div>

          <footer className="rv-modal__footer">
            <button type="button" className="rv-btn rv-btn--ghost" onClick={handleCancel} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="rv-btn rv-btn--primary" disabled={loading}>
              {loading ? "Saving..." : isEditing ? "Save Changes" : "Submit Review"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}