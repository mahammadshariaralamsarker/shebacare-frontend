"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

// Forgot password by email OTP: email -> code + new password -> login.
export default function ForgotPasswordPage() {
  const { forgotPassword, resetPassword, resendOtp } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(1); // 1 = email, 2 = OTP + new password
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  function showMailStatus(res) {
    setInfo(
      (res?.message || "If an account exists for this email, an OTP was sent.") +
        (res?.devOtp ? ` Dev mode OTP: ${res.devOtp}` : " Check your inbox (and spam folder).")
    );
    setResendIn(60);
  }

  async function onRequest(e) {
    e.preventDefault();
    setError(""); setInfo("");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Please enter a valid email address.");
    setSubmitting(true);
    try {
      showMailStatus(await forgotPassword(email.trim().toLowerCase()));
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function onReset(e) {
    e.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(code.trim())) return setError("Enter the 6-digit code from your email.");
    if (password.length < 6) return setError("New password must be at least 6 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    setSubmitting(true);
    try {
      await resetPassword(email.trim().toLowerCase(), code.trim(), password);
      router.push("/login");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function onResend() {
    setError(""); setInfo("");
    setSubmitting(true);
    try {
      showMailStatus(await resendOtp(email.trim().toLowerCase(), "RESET"));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-x flex justify-center py-12">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-bold text-slate-900">Forgot password</h1>
        <p className="mt-1 text-sm text-slate-500">
          {step === 1
            ? "Enter your account email. We will send a 6-digit reset code (OTP)."
            : `Enter the code sent to ${email} and choose a new password. Code expires in 10 minutes.`}
        </p>

        {info && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {step === 1 ? (
          <form onSubmit={onRequest} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input" autoComplete="email"
                placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button className="btn w-full" disabled={submitting}>
              {submitting ? "Sending OTP..." : "Send Reset Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={onReset} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="otp">Verification code (OTP)</label>
              <input id="otp" className="input text-center text-2xl tracking-[0.5em]" inputMode="numeric"
                autoComplete="one-time-code" placeholder="------" maxLength={6}
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            </div>
            <div>
              <label className="label" htmlFor="password">New password</label>
              <input id="password" type="password" className="input" autoComplete="new-password"
                placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="confirm">Confirm new password</label>
              <input id="confirm" type="password" className="input" autoComplete="new-password"
                placeholder="Repeat your new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <button className="btn w-full" disabled={submitting}>
              {submitting ? "Resetting..." : "Reset Password"}
            </button>
            <div className="flex items-center justify-between text-sm">
              <button type="button" className="font-semibold text-slate-500 hover:underline"
                onClick={() => { setStep(1); setCode(""); setError(""); }}>
                Change Email Address
              </button>
              <button type="button" disabled={submitting || resendIn > 0}
                className="font-semibold text-brand-700 hover:underline disabled:opacity-50"
                onClick={onResend}>
                {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          Remembered it? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Log In</Link>
        </p>
      </div>
    </div>
  );
}
