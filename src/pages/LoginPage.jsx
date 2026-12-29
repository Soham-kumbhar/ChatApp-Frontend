import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ identifier: identifier.trim(), password });
      navigate("/");
    } catch (err) {
      setError(err.message || "Invalid credentials. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center p-gutter-md sm:p-gutter-xl bg-surface-container-low">
      <div className="w-full max-w-md bg-surface border border-outline-variant rounded-md p-gutter-xl sm:p-section shadow-sm flex flex-col gap-gutter-lg sm:gap-gutter-xl">
        {/* ChatApp Logo and Name */}
        <header className="flex flex-col items-center gap-gutter-md text-center">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-10 h-10 rounded bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined text-[22px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                chat_bubble
              </span>
            </div>
            <span className="font-headline text-[28px] leading-[34px] font-bold tracking-[-0.3px] text-on-surface">
              ChatApp
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-[22px] leading-[28px] font-semibold tracking-[-0.2px] text-on-surface">
              Sign in to your account
            </h1>
            <p className="text-[13px] leading-[18px] text-on-surface-variant">
              Enter your username or email and password to open your messages.
            </p>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="px-gutter-md py-gutter-sm rounded bg-error-container text-on-error-container text-[13px] font-medium"
          >
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="text-[14px] leading-[20px] font-semibold text-on-surface">
              Username or Email
            </span>
            <input
              type="text"
              name="identifier"
              autoComplete="username"
              placeholder="alex@chatapp.io"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              className="w-full px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface text-[14px] leading-[20px] text-on-surface placeholder:text-outline focus:border-primary-container focus:ring-2 focus:ring-primary-tint focus:outline-none transition-colors duration-120"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="text-[14px] leading-[20px] font-semibold text-on-surface">
              Password
            </span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface text-[14px] leading-[20px] text-on-surface placeholder:text-outline focus:border-primary-container focus:ring-2 focus:ring-primary-tint focus:outline-none transition-colors duration-120"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-primary-container hover:bg-primary disabled:opacity-60 text-on-primary-container text-[14px] leading-[20px] font-semibold transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
          >
            <span>{submitting ? "Signing in..." : "Sign in"}</span>
          </button>
        </form>

        {/* Link to Registration Page */}
        <footer className="pt-gutter-md border-t border-outline-variant text-center">
          <p className="text-[13px] leading-[18px] text-on-surface-variant">
            Don&apos;t have an account?
            <Link
              to="/register"
              className="text-[14px] font-semibold text-primary hover:underline ml-gutter-xs"
            >
              Create an account
            </Link>
          </p>
        </footer>
      </div>
    </main>
  );
}
