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
};
