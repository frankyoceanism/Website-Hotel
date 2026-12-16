import { useEffect, useState } from "react";
import { adminApi } from "../../data/adminservice.js";
import { PageHead, Badge, formatDate } from "./admin_ui.jsx";

const FILTERS = [
  ["all", "Semua"],
  ["visible", "Tampil di Publik"],
  ["hidden", "Tersembunyi"],
];

const SORTS = [
  ["newest", "Terbaru"],
  ["highest", "Rating tertinggi"],
  ["lowest", "Rating terendah"],
];

const PER_PAGE = 10;

function RatingCats({ ratings }) {
  const items = [
    ["Service", ratings.service],
    ["Kebersihan", ratings.cleanliness],
    ["Fasilitas", ratings.amenities],
    ["Nilai", ratings.value],
  ];
  if (ratings.dining !== null) items.push(["Dining", ratings.dining]);
  return (
    <span className="adm-cat">
      {items.map(([label, val]) => (
        <span key={label}>
          {label} <strong>{val}</strong>
        </span>
      ))}
    </span>
  );
}

// Dashboard ratings: all reviews and moderation actions are provided by admin API.
function AdminRatings() {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});

  useEffect(() => {
    let batal = false;
    adminApi.getAdminReviews({ visibility: filter, sort, page, per_page: PER_PAGE }).then((res) => {
      if (batal) return;
      setLoading(false);
      setFetching(false);
      if (res.ok) {
        setReviews(res.reviews || []);
        setPagination(res.pagination || null);
        setCounts(res.counts || null);
        setError("");
        if (res.pagination && res.pagination.total > 0 && page > res.pagination.total_pages) {
          setPage(res.pagination.total_pages);
        }
      } else {
        setError(res.message || "Gagal memuat review.");
      }
    });
    return () => {
      batal = true;
    };
  }, [filter, sort, page, reloadKey]);

  const countOf = (key) => (counts ? counts[key === "all" ? "total" : key] : "—");

  const pilihFilter = (key) => {
    setFetching(true);
    setFilter(key);
    setPage(1);
  };

  const pilihSort = (e) => {
    setFetching(true);
    setSort(e.target.value);
    setPage(1);
  };

  const moderate = async (review, patch) => {
    setSavingId(review.id);
    const res = await adminApi.updateAdminReview(review.id, patch);
    setSavingId(null);
    if (!res.ok) {
      setError(res.message || "Gagal memperbarui review.");
      return;
    }
    setReloadKey((key) => key + 1);
  };

  const subtitle = counts
    ? `Atur visibilitas dan balasan ulasan. Semua rating tetap masuk ke overall. Saat ini ${counts.visible} tampil · ${counts.hidden} tersembunyi.`
    : "Lihat dan atur visibilitas ulasan tamu.";

  return (
    <>
      <PageHead eyebrow="Review Tamu" title="Ratings" subtitle={subtitle} />

      <section className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-chips">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`adm-chip ${filter === key ? "is-active" : ""}`}
                onClick={() => pilihFilter(key)}
              >
                {label} <span>{countOf(key)}</span>
              </button>
            ))}
          </div>
          <select className="adm-input adm-sort" value={sort} onChange={pilihSort} aria-label="Urutkan review">
            {SORTS.map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>

        {error ? (
          <div className="adm-state">
            <p>{error}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={() => setReloadKey((k) => k + 1)}>
              Coba lagi
            </button>
          </div>
        ) : loading ? (
          <p className="adm-state">Loading…</p>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Pengguna</th>
                    <th>Tanggal</th>
                    <th>Overall</th>
                    <th>Kategori</th>
                    <th>Komentar</th>
                    <th>Moderasi</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((r) => (
                    <tr key={r.id}>
                      <td className="adm-strong">{r.username}</td>
                      <td>{formatDate(r.createdAt ? new Date(r.createdAt).getTime() : null)}</td>
                      <td className="adm-strong">{Number(r.overall).toFixed(1)}</td>
                      <td><RatingCats ratings={r.ratings} /></td>
                      <td className="adm-comment">
                        <p>{r.comment || "—"}</p>
                        <textarea
                          className="adm-input adm-review-reply"
                          aria-label={`Balasan admin untuk ${r.username}`}
                          placeholder="Tulis balasan untuk ulasan ini"
                          maxLength={2000}
                          value={replyDrafts[r.id] ?? r.adminReply ?? ""}
                          onChange={(event) => setReplyDrafts((drafts) => ({ ...drafts, [r.id]: event.target.value }))}
                        />
                        <button
                          type="button"
                          className="adm-link"
                          disabled={savingId === r.id}
                          onClick={() => moderate(r, { adminReply: replyDrafts[r.id] ?? r.adminReply ?? "" })}
                        >
                          Simpan balasan
                        </button>
                      </td>
                      <td>
                        <Badge kind={r.visible ? "visible" : "hidden"} />
                        <button
                          type="button"
                          className="adm-link adm-review-visibility"
                          disabled={savingId === r.id}
                          onClick={() => moderate(r, { visible: !r.visible })}
                        >
                          {r.visible ? "Sembunyikan" : "Tampilkan"}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {reviews.length === 0 && (
                    <tr><td className="adm-empty" colSpan={6}>Nggak ada review yang ketemu.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="adm-pager">
              <span className="adm-pager__info">
                {fetching
                  ? "Memuat…"
                  : pagination
                    ? `Halaman ${pagination.page} dari ${Math.max(pagination.total_pages, 1)} · ${pagination.total} review`
                    : ""}
              </span>
              <div className="adm-pager__btns">
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  disabled={page <= 1 || fetching}
                  onClick={() => { setFetching(true); setPage((p) => Math.max(1, p - 1)); }}
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  disabled={!pagination || page >= pagination.total_pages || fetching}
                  onClick={() => { setFetching(true); setPage((p) => p + 1); }}
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}

export default AdminRatings;
