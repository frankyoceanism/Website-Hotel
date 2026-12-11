import { forwardRef } from 'react'
import { Link } from 'react-router'
import { MapPin, Phone } from 'lucide-react'
import { HOTEL_NAME, HOTEL_POSITION, HOTEL_PHONE, HOTEL_PHONE_HREF } from '../../data/hotel.js'
import { useReviewSummary } from '../../data/useReviewSummary.js'
import './HotelBar.css'

function Stars({ value }) {
  return (
    <span className="hb-stars" role="img" aria-label={`Rating: ${value.toFixed(1)} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i)) * 100
        return (
          <span key={i} className="hb-star" aria-hidden="true">
            ★
            <span className="hb-star__fill" style={{ width: `${fill}%` }}>★</span>
          </span>
        )
      })}
    </span>
  )
}

// Tab navigasi halaman khusus mobile (label & path sama dengan navbar desktop)
const MOBILE_TABS = [
  { to: '/', label: 'Overview' },
  { to: '/rooms', label: 'Accommodations' },
  { to: '/experiences', label: 'Experiences' },
];

const HotelBar = forwardRef(({ scrolled = false, currentPath = '' }, ref) => {
  const { data, loading } = useReviewSummary()

  const hasReviews = data && data.totalReviews && data.totalReviews > 0
  const overall = hasReviews ? data.overallRating : null
  const total = hasReviews ? data.totalReviews : 0

  return (
    <div className={`hotel-bar ${scrolled ? 'hotel-bar-solid' : 'hotel-bar-transparent'}`} ref={ref}>
      <div className="hotel-bar__inner">
        {/* Konten desktop (nama hotel, rating, map, telepon) — disembunyikan di mobile */}
        <div className="hotel-bar__desktop-content">
          <div className="hotel-bar__left">
            <span className="hotel-bar__name">{HOTEL_NAME}</span>
            {loading && <span className="hotel-bar__skeleton" aria-hidden="true" />}
            {!loading && !hasReviews && <span className="hotel-bar__noreviews">No reviews yet</span>}
            {!loading && hasReviews && (
              <>
                <Stars value={overall} />
                <span className="hotel-bar__rating">{overall.toFixed(1)}</span>
                <span className="hotel-bar__sep" aria-hidden="true">•</span>
                <Link to="/reviews" className="hotel-bar__reviews-link">
                  {total === 1 ? '1 Review' : `${total} Reviews`}
                </Link>
              </>
            )}
          </div>
          <div className="hotel-bar__right">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${HOTEL_POSITION[0]},${HOTEL_POSITION[1]}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hotel-bar__action"
            >
              <MapPin size={20} />
              <span>VIEW MAP</span>
            </a>
            <a href={HOTEL_PHONE_HREF} className="hotel-bar__action">
              <Phone size={20} />
              <span>{HOTEL_PHONE}</span>
            </a>
          </div>
        </div>

        {/* Konten khusus mobile: navigasi halaman */}
        <nav className="hotel-bar__mobile-nav" aria-label="Page navigation">
          {MOBILE_TABS.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              className={`hotel-bar__mobile-tab ${currentPath === tab.to ? 'is-active' : ''}`}
              aria-current={currentPath === tab.to ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
})

export default HotelBar
