import BookingSummary from "./booking_sum.jsx";

// Logo sementara berupa teks. Ganti dengan <img> kalau file logo sudah ada.

const photos = (slug) => [`/images/${slug}.webp`];

const BANKS = [
  { id: "BCA", foto: photos("bca") },
  { id: "MANDIRI", foto: photos("mandiri") },
  { id: "BNI", foto: photos("bni") },
];

function PaymentStep({ summary, busy, onBank, onConfirm }) {
  return (
    <section className="bk-pay">
      <div className="bk-card">
        <BookingSummary summary={summary} />

        <h4 className="bk-sum__sub bk-pay__heading">Payment</h4>
        <div className="bk-banks">
          {BANKS.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`bk-bank bk-bank--${b.id.toLowerCase()}${summary.bank === b.id ? " is-on" : ""}`}
              onClick={() => onBank(b.id)}
              aria-pressed={summary.bank === b.id}
            >
              <img
                src={b.foto}
                alt={`${b.id} bank logo`}
                loading="lazy"
              />
            </button>
          ))}
        </div>
        <p className="bk-note">Nomor VA bakal muncul setelah kamu konfirmasi, ya.</p>

        <button type="button" className="bk-btn" disabled={busy} onClick={onConfirm}>
          {busy ? "Processing…" : "Confirm"}
        </button>
      </div>
    </section>
  );
}

export default PaymentStep;