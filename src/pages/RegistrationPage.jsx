import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function RegistrationPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
      });
      navigate("/");
    } catch (err) {
      setError(err.message || "Could not create account. Please check your details.");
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
              Create your account
            </h1>
            <p className="text-[13px] leading-[18px] text-on-surface-variant">
              Set up your profile to start messaging colleagues.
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

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="text-[14px] leading-[20px] font-semibold text-on-surface">
              Username
            </span>
            <input
              type="text"
              name="username"
              autoComplete="username"
              placeholder="alex_morgan"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface text-[14px] leading-[20px] text-on-surface placeholder:text-outline focus:border-primary-container focus:ring-2 focus:ring-primary-tint focus:outline-none transition-colors duration-120"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="text-[14px] leading-[20px] font-semibold text-on-surface">
              Email
            </span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="alex@chatapp.io"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
              autoComplete="new-password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface text-[14px] leading-[20px] text-on-surface placeholder:text-outline focus:border-primary-container focus:ring-2 focus:ring-primary-tint focus:outline-none transition-colors duration-120"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="text-[14px] leading-[20px] font-semibold text-on-surface">
              Confirm password
            </span>
            <input
              type="password"
              name="confirm-password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface text-[14px] leading-[20px] text-on-surface placeholder:text-outline focus:border-primary-container focus:ring-2 focus:ring-primary-tint focus:outline-none transition-colors duration-120"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-primary-container hover:bg-primary disabled:opacity-60 text-on-primary-container text-[14px] leading-[20px] font-semibold transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
          >
            <span>{submitting ? "Creating account..." : "Create account"}</span>
          </button>
        </form>

        {/* Link to Login Page */}
        <footer className="pt-gutter-md border-t border-outline-variant text-center">
          <p className="text-[13px] leading-[18px] text-on-surface-variant">
            Already have an account?
            <Link
              to="/login"
              className="text-[14px] font-semibold text-primary hover:underline ml-gutter-xs"
            >
              Sign in
            </Link>
          </p>
        </footer>
      </div>
    </main>
  );
}
