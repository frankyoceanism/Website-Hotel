export async function request(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      credentials: "include",
    });
  } catch {
    return { ok: false, status: 0, error: "Unable to connect to the server." };
  }

  const data = await res.json().catch(() => ({}));

  return {
    ok: res.ok,
    status: res.status,
    // objek dibuka ke atas (result.user, result.error); array lewat result.data
    ...(Array.isArray(data) ? {} : data),
    data,
  };
}

export const api = {
  login: (body) =>
    request("/api/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  register: (body) =>
    request("/api/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  logout: () =>
    request("/api/logout", {
      method: "POST",
    }),

  me: () => request("/api/me"),

  forgotPassword: (body) =>
    request("/api/forgot-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  resetPassword: (body) =>
    request("/api/reset-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Reviews
  getReviewsSummary: () => request("/api/reviews/summary"),
  getReviews: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/reviews${qs ? `?${qs}` : ""}`);
  },
  getEligibleBookings: () => request("/api/reviews/eligible-bookings"),
  createReview: (body) =>
    request("/api/reviews", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateReview: (id, body) =>
    request(`/api/reviews/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  deleteReview: (id) =>
    request(`/api/reviews/${id}`, {
      method: "DELETE",
    }),
};
