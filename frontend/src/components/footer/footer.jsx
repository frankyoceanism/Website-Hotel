import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import rooms from '../../data/rooms.js'
import experiences from '../../data/experiences.js'
import { useAuth } from '../../data/authcontext.jsx'
import { api } from '../../api.js'
import './footer.css'

const ROOM_LINKS = rooms.map((r) => r.name)

const EXPERIENCE_LINKS = experiences.map((e) => e.title)

const NAV_LINKS = [
  { label: 'Beranda', to: '/' },
  { label: 'Kamar', to: '/rooms' },
  { label: 'Pengalaman', to: '/experiences' },
  { label: 'Booking', to: '/bookings' },
  { label: 'Ulasan Tamu', to: '/reviews' },
]

function StarRating({ rating, size = 16 }) {
  const stars = [1, 2, 3, 4, 5];
  const r = rating ?? 0;
  return (
    <div className="rv-stars" role="img" aria-label={`Rating: ${r} out of 5`} style={{ fontSize: size }}>
      {stars.map((n) => (
        <span key={n} className={`rv-star ${n <= Math.round(r) ? "filled" : ""}`}>
          ★
        </span>
      ))}
    </div>
  );
}

function GuestRatingsSection() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;
    api.getReviewsSummary().then((res) => {
      if (!mounted) return;
      if (res.ok) {
        setSummary(res);
      } else {
        setError(true);
      }
    }).catch(() => {
      if (mounted) setError(true);
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return (
      <div className="footer__section footer__guest-ratings">
        <h3 className="footer__section-title">Guest Ratings</h3>
        <div className="footer__ratings-skeleton">
          <div className="skeleton skeleton--score"></div>
          <div className="skeleton skeleton--stars"></div>
          <div className="skeleton skeleton--count"></div>
          <div className="skeleton skeleton--link"></div>
        </div>
      </div>
    );
  }

  const toNumber = (val) => {
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
  };

  const overallRating = toNumber(summary?.overallRating);
  const totalReviews = toNumber(summary?.totalReviews);
  const hasReviews = totalReviews > 0;

  if (error || !summary || !hasReviews) {
    return (
      <div className="footer__section footer__guest-ratings">
        <h3 className="footer__section-title">Guest Ratings</h3>
        <p className="footer__ratings-empty">Belum ada ulasan nih.</p>
        <Link to="/reviews" className="footer__link footer__ratings-link">
          Read all reviews
        </Link>
      </div>
    );
  }

  return (
    <div className="footer__section footer__guest-ratings">
      <h3 className="footer__section-title">Guest Ratings</h3>
      <div className="footer__ratings-summary">
        <div className="footer__ratings-score">
          <span className="footer__ratings-value">{overallRating.toFixed(1)}</span>
          <div className="footer__ratings-stars">
            <StarRating rating={overallRating} size={18} />
          </div>
          <span className="footer__ratings-count">{totalReviews} reviews</span>
        </div>
        <Link to="/reviews" className="footer__link footer__ratings-link">
          Read all reviews
        </Link>
      </div>
    </div>
  );
}

export default function Footer() {
  const year = new Date().getFullYear()
  const { openAuth } = useAuth()

  return (
    <footer className="site-footer" aria-label="Footer">
      <div className="footer__grid">
        {/* ---------- Brand ---------- */}
        <div className="footer__brand">
          <img src="/logo.png" alt="Gloriana" className="footer__brand-logo" />
          <div className="footer__logo">Gloriana</div>
          <p className="footer__brand-desc">
            Hotel mewah di tengah Surabaya — suasananya modern tapi tetap berasa lokal,
            dan semua pengalaman untuk kamu kami layani.
          </p>
          <div className="footer__social">
            <a href="#" aria-label="Instagram">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                <line x1="17.5" y1="17.5" x2="17.51" y2="17.5" />
              </svg>
            </a>
            <a href="#" aria-label="Facebook">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
              </svg>
            </a>
            <a href="#" aria-label="Twitter">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" />
              </svg>
            </a>
          </div>
        </div>

        {/* ---------- Rooms ---------- */}
        <div className="footer__section">
          <Link to="/rooms" className="footer__section-link">
            <h3 className="footer__section-title">Rooms</h3>
          </Link>
          <ul className="footer__list">
            {ROOM_LINKS.map((name) => (
              <li key={name} className="footer__list-item">
                <Link to={`/rooms?room=${encodeURIComponent(name)}`} className="footer__link">
                  {name}
                </Link>
              </li>
            ))}
            <li className="footer__list-item">
              <Link to="/rooms" className="footer__link footer__link--all">
                Lihat semua kamar
              </Link>
            </li>
          </ul>
        </div>

        {/* ---------- Experience ---------- */}
        <div className="footer__section">
          <Link to="/experiences" className="footer__section-link">
            <h3 className="footer__section-title">Experiences</h3>
          </Link>
          <ul className="footer__list">
            {EXPERIENCE_LINKS.map((title) => (
              <li key={title} className="footer__list-item">
                <Link to={`/experiences?experience=${encodeURIComponent(title)}`} className="footer__link">
                  {title}
                </Link>
              </li>
            ))}
            <li className="footer__list-item">
              <Link to="/experiences" className="footer__link footer__link--all">
                Jelajahi semua
              </Link>
            </li>
          </ul>
        </div>

        {/* ---------- Location ---------- */}
        <div className="footer__section">
          <h3 className="footer__section-title">Location</h3>
          <address className="footer__address" style={{ fontStyle: 'normal' }}>
            <p>Gloriana Hotel</p>
            <p>
              Jl. Tentara Genie Pelajar 26<br />
              Surabaya, Jawa Timur 60252<br />
              Indonesia
            </p>
            <a href="tel:+6285733590218" className="footer__link">
              Tel: +62 857-3359-0218
            </a>
          </address>
          <div className="footer__hours">
            <p><strong>Check-in:</strong> 14:00</p>
            <p><strong>Check-out:</strong> 12:00</p>
          </div>
        </div>

        {/* ---------- Quick Nav (moved from bottom bar) ---------- */}
        <div className="footer__section">
          <h3 className="footer__section-title">Menu</h3>
          <ul className="footer__list">
            {NAV_LINKS.map(({ label, to }) => (
              <li key={label} className="footer__list-item">
                <Link to={to} className="footer__link">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* ---------- Guest Ratings ---------- */}
        <GuestRatingsSection />

        {/* ---------- Newsletter ---------- */}
        <div className="footer__section footer__newsletter">
          <h3 className="footer__section-title">Newsletter</h3>
          <p className="footer__newsletter-desc">
            Info kamar dan pengalaman terbaru langsung dikirim ke email kamu.
          </p>
          <button type="button" className="footer__btn" onClick={() => openAuth()}>
            Masuk
          </button>
          <p className="footer__newsletter-note">
            Tenang aja, nggak bakal spam. Kamu bisa berhenti kapan aja kok.
          </p>
        </div>
      </div>

      {/* ---------- Bottom bar ---------- */}
      <div className="footer__bottom">
        <div className="footer__bottom-left">
          &copy; {year} Gloriana Hotel. All rights reserved.
        </div>
      </div>
    </footer>
  )
}