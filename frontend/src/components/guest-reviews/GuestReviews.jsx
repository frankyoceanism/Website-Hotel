import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router";
import { request } from "../../api.js";
import "./GuestReviews.css";

const CATEGORIES = [
  { key: "service", label: "Service & Staff" },
  { key: "cleanliness", label: "Cleanliness" },
  { key: "dining", label: "Dining" },
  { key: "amenities", label: "Amenities" },
  { key: "value", label: "Value for Money" },
];

function StarRating({ rating, size = 16, interactive = false, onChange, value }) {
  const stars = [1, 2, 3, 4, 5];
  const r = rating ?? value ?? 0;
  return (
    <div className="rv-stars" role="img" aria-label={`Rating: ${r} out of 5`}>
      {stars.map((n) => (
        <span
          key={n}
          className={`rv-star ${n <= Math.round(r) ? "filled" : ""}`}
          onClick={interactive && onChange ? () => onChange(n) : undefined}
          style={{ fontSize: size }}
        >
          ★
        </span>
      ))}
    </div>
  );
}

function CategoryBar({ label, value, max = 5 }) {
  const pct = value ? (value / max) * 100 : 0;
  return (
    <div className="rv-catbar">
      <div className="rv-catbar__label">
        <span>{label}</span>
        <span className="rv-catbar__value">{value !== null && value !== undefined ? value.toFixed(1) : "N/A"}</span>
      </div>
      <div className="rv-catbar__track" role="progressbar" aria-valuenow={value ?? 0} aria-valuemin={0} aria-valuemax={max}>
        <div className="rv-catbar__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function StarDistribution({ distribution }) {
  const maxCount = Math.max(...Object.values(distribution), 1);
  return (
    <div className="rv-dist" aria-label="Rating distribution">
      {[5, 4, 3, 2, 1].map((star) => (
        <div key={star} className="rv-dist__row">
          <span className="rv-dist__star">{star}★</span>
          <div className="rv-dist__bar">
            <div
              className="rv-dist__fill"
              style={{ width: `${(distribution[String(star)] / maxCount) * 100}%` }}
            />
          </div>
          <span className="rv-dist__count">{distribution[String(star)]}</span>
        </div>
      ))}
    </div>
  );
}

function ReviewCard({ review }) {
  return (
    <article className="rv-review">
      <header className="rv-review__head">
        <div className="rv-review__user">
          <strong>{review.username}</strong>
          <span className="rv-badge">Verified Stay</span>
        </div>
        <time className="rv-review__date" dateTime={review.createdAt}>
          {review.createdAt ? new Date(review.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : ""}
        </time>
      </header>
      <div className="rv-review__ratings">
        {CATEGORIES.map((cat) => (
          <div key={cat.key} className="rv-review__cat">
            <small>{cat.label}</small>
            <StarRating rating={review.ratings?.[cat.key]} size={14} />
          </div>
        ))}
      </div>
      <p className="rv-review__comment">{review.comment}</p>
      {review.adminReply && (
        <div className="rv-review__reply">
          <strong>Balasan Gloriana</strong>
          <p>{review.adminReply}</p>
        </div>
      )}
    </article>
  );
}

function GuestReviews() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [summary, setSummary] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState({ page: 1, per_page: 10, total: 0, total_pages: 1 });

  // Read initial params from URL
  const initialRating = searchParams.get("rating") || "";
  const initialSort = searchParams.get("sort") || "newest";
  const initialPage = parseInt(searchParams.get("page") || "1", 10);

  const [ratingFilter, setRatingFilter] = useState(initialRating);
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await request("/api/reviews/summary");
      if (res.ok) setSummary(res);
      else setError("Failed to load review summary.");
    } catch {
      setError("Failed to load review summary.");
    }
  }, []);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      per_page: "10",
    });
    if (ratingFilter) params.set("rating", ratingFilter);
    if (sort) params.set("sort", sort);

    try {
      const res = await request(`/api/reviews?${params.toString()}`);
      if (res.ok) {
        setReviews(res.reviews || []);
        setPagination(res.pagination || { page: 1, per_page: 10, total: 0, total_pages: 1 });
      } else {
        setError(res.error || "Failed to load reviews.");
        setReviews([]);
      }
    } catch {
      setError("Failed to load reviews.");
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [page, ratingFilter, sort]);

  // Sync URL with filters
  useEffect(() => {
    const params = new URLSearchParams();
    if (ratingFilter) params.set("rating", ratingFilter);
    if (sort !== "newest") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    setSearchParams(params, { replace: true });
  }, [ratingFilter, sort, page, setSearchParams]);

  useEffect(() => {
    fetchSummary();
    fetchReviews();
  }, [fetchSummary, fetchReviews]);

  const handleRatingChange = (rating) => {
    setRatingFilter(rating === ratingFilter ? "" : rating);
    setPage(1);
  };

  const handleSortChange = (newSort) => {
    setSort(newSort);
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.total_pages) {
      setPage(newPage);
    }
  };

  if (loading && !summary) {
    return (
      <main className="rv">
        <div className="rv-loader">Loading reviews…</div>
      </main>
    );
  }

  return (
    <main className="rv">
      <header className="rv-header">
        <h1 className="rv-title">Guest Reviews</h1>
        <p className="rv-subtitle">Apa kata tamu soal nginap di Gloriana</p>
      </header>

      {summary && (
        <section className="rv-summary" aria-labelledby="summary-title">
          <h2 id="summary-title" className="rv-section-title">Overall Rating</h2>
          <div className="rv-summary__grid">
            <div className="rv-summary__overall">
              <div className="rv-score">{summary.overallRating?.toFixed(1) || "0.0"}</div>
              <div className="rv-score__stars">
                <StarRating rating={summary.overallRating} size={24} />
              </div>
              <div className="rv-score__count">{summary.totalReviews || 0} reviews</div>
            </div>
            <div className="rv-summary__distribution">
              <StarDistribution distribution={summary.starDistribution || {}} />
            </div>
            <div className="rv-summary__categories">
              <h3 className="rv-section-title rv-section-title--small">Category Ratings</h3>
              {CATEGORIES.map((cat) => (
                <CategoryBar
                  key={cat.key}
                  label={cat.label}
                  value={summary.categoryAverages?.[cat.key] ?? null}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="rv-filters" aria-label="Review filters">
        <div className="rv-filters__group">
          <label className="rv-filter-label">Filter by rating</label>
          <div className="rv-filter-chips" role="group" aria-label="Rating filter">
            {["", 5, 4, 3, 2, 1].map((r) => (
              <button
                key={r || "all"}
                className={`rv-chip ${ratingFilter === String(r) ? "active" : ""}`}
                onClick={() => handleRatingChange(String(r))}
                aria-pressed={ratingFilter === String(r)}
              >
                {r ? `${r}★` : "All"}
              </button>
            ))}
          </div>
        </div>
        <div className="rv-filters__group">
          <label className="rv-filter-label" htmlFor="sort-select">Sort by</label>
          <select
            id="sort-select"
            className="rv-select"
            value={sort}
            onChange={(e) => handleSortChange(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="highest">Highest rated</option>
            <option value="lowest">Lowest rated</option>
          </select>
        </div>
      </section>

      {error && <div className="rv-error" role="alert">{error}</div>}

      <section className="rv-list" aria-label="Guest reviews">
        {reviews.length === 0 ? (
          <p className="rv-empty">Belum ada ulasan. Kamu yang pertama share pengalamanmu, yuk!</p>
        ) : (
          <>
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
            {pagination.total_pages > 1 && (
              <nav className="rv-pagination" aria-label="Pagination">
                <button
                  className="rv-page-btn"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  aria-label="Previous page"
                >
                  ← Prev
                </button>
                <span className="rv-page-info" aria-live="polite">
                  Page {page} of {pagination.total_pages}
                </span>
                <button
                  className="rv-page-btn"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= pagination.total_pages}
                  aria-label="Next page"
                >
                  Next →
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default GuestReviews;
