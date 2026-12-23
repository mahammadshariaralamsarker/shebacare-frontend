"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { dashboardFor } from "@/lib/api";
import GoogleButton from "@/components/GoogleButton";
import AuthShell, {
  Alert, Divider, Field, OtpInput, PasswordField, PasswordStrength, StepIndicator, SubmitButton,
} from "@/components/AuthShell";
import { Loading } from "@/components/ui";

// Registration is email-OTP verified:
// step 1 form -> backend emails a 6-digit code -> step 2 enter code ->
// account created + logged in. No account exists before verification.
function RegisterForm() {
  const { requestRegisterOtp, verifyRegisterOtp, resendOtp } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [step, setStep] = useState(1); // 1 = form, 2 = OTP
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [googleAccount, setGoogleAccount] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  function go(user) {
    router.push(next && next.startsWith("/") ? next : dashboardFor(user?.role));
  }

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  function showMailStatus(res) {
    // devOtp only comes back in local dev without SMTP configured.
    setInfo(
      (res?.message || "OTP sent to your email.") +
        (res?.devOtp ? ` Dev mode OTP: ${res.devOtp}` : " Check your inbox (and spam folder).")
    );
    setResendIn(60);
  }

  async function onSubmitForm(e) {
    e.preventDefault();
    setError(""); setInfo("");
    if (form.name.trim().length < 2) return setError("Please enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("Please enter a valid email address.");
    if (form.password.length < 6) return setError("Password must be at least 6 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setSubmitting(true);
    try {
      const res = await requestRegisterOtp(
        form.name.trim(), form.email.trim().toLowerCase(), form.password, form.phone.trim()
      );
      showMailStatus(res);
      setStep(2);
    } catch (err) {
      setError(err.message);
      if (err.code === "GOOGLE_ACCOUNT") setGoogleAccount(true);
    } finally {
      setSubmitting(false);
    }
  }

  async function onVerify(e) {
    e.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(code.trim())) return setError("Enter the 6-digit code from your email.");
    setSubmitting(true);
    try {
      go(await verifyRegisterOtp(form.email.trim().toLowerCase(), code.trim()));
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
      showMailStatus(await resendOtp(form.email.trim().toLowerCase(), "REGISTER"));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title={step === 1 ? "Create your account" : "Verify your email"}
      subtitle={
        step === 1
          ? "Register as a patient. We will email you a 6-digit verification code."
          : <>Enter the 6-digit code sent to <span className="font-semibold text-slate-700 break-all">{form.email}</span>. It expires in 10 minutes.</>
      }
    >
      <StepIndicator step={step} labels={["Your details", "Verify email"]} />

      {(info || error) && (
        <div className="mb-4 space-y-3">
          <Alert tone="success">{info}</Alert>
          <Alert tone={googleAccount ? "warn" : "error"}>
            {error && <>{error}{googleAccount && step === 1 && " Use the highlighted Google button below."}</>}
          </Alert>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={onSubmitForm} className="mt-6 space-y-4" noValidate>
          <Field id="name" label="Full name" icon="user" autoComplete="name"
            placeholder="Your full name" value={form.name} onChange={set("name")} disabled={submitting} />
          <Field id="email" label="Email" icon="mail" type="email" autoComplete="email"
            placeholder="you@example.com" value={form.email} onChange={set("email")} disabled={submitting} />
          <Field id="phone" label="Phone (optional)" icon="phone" type="tel" autoComplete="tel"
            placeholder="01XXXXXXXXX" value={form.phone} onChange={set("phone")} disabled={submitting} />
          <div>
            <PasswordField id="password" label="Password" autoComplete="new-password"
              placeholder="At least 6 characters" value={form.password}
              onChange={set("password")} disabled={submitting} />
            <PasswordStrength value={form.password} />
          </div>
          <PasswordField id="confirm" label="Confirm password" autoComplete="new-password"
            placeholder="Repeat your password" value={form.confirm}
            onChange={set("confirm")} disabled={submitting} />
          <SubmitButton busy={submitting} busyText="Sending verification code...">
            Send Verification Code
          </SubmitButton>
          <p className="text-center text-xs text-slate-400">
            Your account is created only after email verification.
          </p>
        </form>
      )}
      {step === 1 && (
        <>
          <Divider>or continue with Google</Divider>
          <GoogleButton onDone={go} highlight={googleAccount} />
          <p className="mx-auto mt-2.5 max-w-sm text-center text-xs leading-relaxed text-slate-400">
            No password needed with Google. Already have a password account
            with this email? Google signs into that same account — no duplicate.
          </p>
        </>
      )}
      {step !== 1 && (
        <form onSubmit={onVerify} className="mt-6 space-y-5" noValidate>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Verification code</label>
            <OtpInput value={code} onChange={setCode} disabled={submitting} />
            <p className="mt-2 text-center text-xs text-slate-400">Tip: you can paste the whole code.</p>
          </div>
          <SubmitButton busy={submitting} busyText="Verifying...">
            Verify and Create Account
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
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-brand-700 hover:underline">Log In</Link>
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return <Suspense fallback={<Loading />}><RegisterForm /></Suspense>;
}
