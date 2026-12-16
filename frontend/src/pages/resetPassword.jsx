import { useState } from "react";
import { useSearchParams, Link } from "react-router";
import { api } from "../api.js";
import "../components/authentification/auth.css";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy || done) return;

    if (password !== confirm) {
      setMessage({ type: "error", text: "Passwords do not match." });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      setMessage({ type: "error", text: "Password must be 6 to 128 characters." });
      return;
    }

    setBusy(true);
    setMessage({ type: "", text: "" });

    try {
      const result = await api.resetPassword({ token, password });

      if (!result.ok) {
        throw new Error(
          result.error || result.message || "Unable to reset your password."
        );
      }

      setDone(true);
      setMessage({
        type: "success",
        text: result.message ||
          "Your password has been reset. Please sign in with your new password.",
      });
      setPassword("");
      setConfirm("");
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Unable to connect to server.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth" style={{ position: "static" }}>
      <div className="auth__dialog auth__dialog--signin" role="dialog" aria-labelledby="reset-title">
        <div className="auth__body">
          <h2 id="reset-title" className="auth__heading auth__heading--center">
            RESET PASSWORD
          </h2>

          {message.text && (
            <p className={`auth__message auth__message--${message.type}`} role="status">
              {message.text}
            </p>
          )}

          {!token ? (
            <p className="auth__text">
              This reset link is invalid or has expired. Please request a new one
              from the sign-in page.
            </p>
          ) : done ? (
            <>
              <p className="auth__text">
                Your password has been changed. You can now sign in with your new
                password.
              </p>
              <p className="auth__switch">
                <Link to="/" className="auth__link">
                  Back to home
                </Link>
              </p>
            </>
          ) : (
            <form onSubmit={handleSubmit} className="auth__form">
              <div className="auth__field">
                <label className="auth__label" htmlFor="reset-password">
                  New Password
                </label>
                <input
                  id="reset-password"
                  className="auth__input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="********"
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="auth__field">
                <label className="auth__label" htmlFor="reset-confirm">
                  Confirm New Password
                </label>
                <input
                  id="reset-confirm"
                  className="auth__input"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="********"
                  autoComplete="new-password"
                  required
                />
              </div>

              <button type="submit" className="auth__submit" disabled={busy}>
                {busy ? "PLEASE WAIT..." : "RESET PASSWORD"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
