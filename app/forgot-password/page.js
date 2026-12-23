"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import AuthShell, {
  Alert, Field, OtpInput, PasswordField, PasswordStrength, StepIndicator, SubmitButton,
} from "@/components/AuthShell";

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
    <AuthShell
      title={step === 1 ? "Forgot your password?" : "Set a new password"}
      subtitle={
        step === 1
          ? "Enter your account email and we will send a 6-digit reset code."
          : <>Enter the code sent to <span className="font-semibold text-slate-700 break-all">{email}</span> and choose a new password. The code expires in 10 minutes.</>
      }
    >
      <StepIndicator step={step} labels={["Your email", "Reset password"]} />

      {(info || error) && (
        <div className="mt-6 space-y-3">
          <Alert tone="success">{info}</Alert>
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={onRequest} className="mt-6 space-y-4" noValidate>
          <Field id="email" label="Email" icon="mail" type="email" autoComplete="email"
            placeholder="you@example.com" value={email}
            onChange={(e) => setEmail(e.target.value)} disabled={submitting} />
          <SubmitButton busy={submitting} busyText="Sending reset code...">
            Send Reset Code
          </SubmitButton>
        </form>
      ) : (
        <form onSubmit={onReset} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Verification code</label>
            <OtpInput value={code} onChange={setCode} disabled={submitting} />
          </div>
          <div>
            <PasswordField id="password" label="New password" autoComplete="new-password"
              placeholder="At least 6 characters" value={password}
              onChange={(e) => setPassword(e.target.value)} disabled={submitting} />
            <PasswordStrength value={password} />
          </div>
          <PasswordField id="confirm" label="Confirm new password" autoComplete="new-password"
            placeholder="Repeat your new password" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} disabled={submitting} />
          <SubmitButton busy={submitting} busyText="Resetting password...">
            Reset Password
          </SubmitButton>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <button type="button" className="font-semibold text-slate-500 hover:text-slate-800 hover:underline"
              onClick={() => { setStep(1); setCode(""); setError(""); }}>
              ← Change email address
            </button>
            <button type="button" disabled={submitting || resendIn > 0}
              className="font-bold text-brand-700 hover:underline disabled:font-medium disabled:text-slate-400 disabled:no-underline"
              onClick={onResend}>
              {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      <p className="mt-7 text-center text-sm text-slate-500">
        Remembered it?{" "}
        <Link href="/login" className="font-bold text-brand-700 hover:underline">Log In</Link>
      </p>
    </AuthShell>
  );
}
