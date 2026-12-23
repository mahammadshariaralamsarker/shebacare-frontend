"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { dashboardFor } from "@/lib/api";
import GoogleButton from "@/components/GoogleButton";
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
    <div className="container-x flex justify-center py-12">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">
          {step === 1
            ? "Register as a patient. We will email you a 6-digit verification code (OTP)."
            : `Enter the 6-digit code sent to ${form.email}. It expires in 10 minutes.`}
        </p>

        {step === 1 && (
          <>
            <div className="mt-6">
              <GoogleButton onDone={go} highlight={googleAccount} />
              <p className="mt-2 text-center text-xs text-slate-500">Have a Google account? Continue with Google — no password needed. Already have a password account with this email? Google will log into that same account, no duplicate will be created.</p>
            </div>
            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200" /> or sign up with email <span className="h-px flex-1 bg-slate-200" />
            </div>
          </>
        )}
        {info && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}
        {error && <p className={`mt-4 rounded-lg px-3 py-2 text-sm ${googleAccount ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"}`}>{error}{googleAccount && " Use the highlighted Google button above."}</p>}

        {step === 1 ? (
          <form onSubmit={onSubmitForm} className="space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" className="input" autoComplete="name" placeholder="Your name"
                value={form.name} onChange={set("name")} />
            </div>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input" autoComplete="email" placeholder="you@example.com"
                value={form.email} onChange={set("email")} />
            </div>
            <div>
              <label className="label" htmlFor="phone">Phone (optional)</label>
              <input id="phone" className="input" autoComplete="tel" placeholder="01XXXXXXXXX"
                value={form.phone} onChange={set("phone")} />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input id="password" type="password" className="input" autoComplete="new-password"
                placeholder="At least 6 characters" value={form.password} onChange={set("password")} />
            </div>
            <div>
              <label className="label" htmlFor="confirm">Confirm password</label>
              <input id="confirm" type="password" className="input" autoComplete="new-password"
                placeholder="Repeat your password" value={form.confirm} onChange={set("confirm")} />
            </div>
            <button className="btn w-full" disabled={submitting}>
              {submitting ? "Sending OTP..." : "Send Verification Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={onVerify} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="otp">Verification code (OTP)</label>
              <input id="otp" className="input text-center text-2xl tracking-[0.5em]" inputMode="numeric"
                autoComplete="one-time-code" placeholder="------" maxLength={6}
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            </div>
            <button className="btn w-full" disabled={submitting}>
              {submitting ? "Verifying..." : "Verify and Create Account"}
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
          Already have an account? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Log In</Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return <Suspense fallback={<Loading />}><RegisterForm /></Suspense>;
}
