import { useEffect } from "react";
import "./experience_detail.css";

function formatPrice(price) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

function ExperienceDetailModal({ experience, onClose }) {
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

  return (
    <div
      className="xp-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="xp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="xp-modal-title"
      >
        <button className="xp-modal-close" onClick={onClose} aria-label="Close modal">
          ×
        </button>

        <img className="xp-modal-image" src={experience.image} alt={experience.title} />

        <div className="xp-modal-content">
          <h2 id="xp-modal-title">{experience.title}</h2>

          <p className="xp-modal-description">{experience.description}</p>

          <div className="xp-modal-specs">
            <div>
              <span>Available</span>
              <strong>{experience.hours}</strong>
            </div>
          </div>

          <div className="xp-modal-footer">
            <div className="xp-modal-price">
              <span>Price</span>
              <strong>{formatPrice(experience.price)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ExperienceDetailModal;
