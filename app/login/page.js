"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { dashboardFor } from "@/lib/api";
import GoogleButton from "@/components/GoogleButton";
import AuthShell, { Alert, Divider, Field, PasswordField, SubmitButton } from "@/components/AuthShell";
import { Loading } from "@/components/ui";

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleAccount, setGoogleAccount] = useState(false);

  function go(user) {
    // Back to the page they originally wanted, else their role dashboard.
    router.push(next && next.startsWith("/") ? next : dashboardFor(user?.role));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Please enter a valid email address.");
    if (!password) return setError("Please enter your password.");
    setSubmitting(true);
    try {
      go(await login(email.trim(), password));
    } catch (err) {
      setError(err.message);
      if (err.code === "GOOGLE_ACCOUNT") setGoogleAccount(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to book and manage your appointments.">
      <form onSubmit={onSubmit} className="mt-7 space-y-4" noValidate>
        <Field id="email" label="Email" icon="mail" type="email" autoComplete="email"
          placeholder="you@example.com" value={email}
          onChange={(e) => setEmail(e.target.value)} disabled={submitting} />
        <PasswordField id="password" label="Password" autoComplete="current-password"
          placeholder="Your password" value={password}
          onChange={(e) => setPassword(e.target.value)} disabled={submitting} />

        <Alert tone={googleAccount ? "warn" : "error"}>
          {error && <>{error}{googleAccount && " Use the highlighted Google button below."}</>}
        </Alert>

        <SubmitButton busy={submitting} busyText="Logging in...">Log In</SubmitButton>

        <p className="text-center text-sm">
          <Link href="/forgot-password" className="font-semibold text-brand-700 hover:underline">
            Forgot your password?
          </Link>
        </p>
      </form>

      <Divider>or continue with Google</Divider>
      <GoogleButton onDone={go} highlight={googleAccount} />
      <p className="mx-auto mt-2.5 max-w-sm text-center text-xs leading-relaxed text-slate-400">
        No password needed with Google. Already have a password account with
        this email? Google signs into that same account — no duplicate.
      </p>

      <div className="mt-7 rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-4">
        <p className="text-center text-[11px] font-bold uppercase tracking-widest text-slate-400">
          Demo accounts — tap to fill
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[["Admin", "admin@sheba.test", "Admin123!"], ["Doctor", "doctor@sheba.test", "Doctor123!"], ["Patient", "patient@sheba.test", "Patient123!"]].map(([label, em, pw]) => (
            <button key={label} type="button" disabled={submitting}
              aria-pressed={email === em}
              className={`rounded-xl border bg-white px-2 py-2.5 text-sm font-semibold shadow-sm transition disabled:opacity-50 ${email === em ? "border-brand-500 text-brand-700 ring-2 ring-brand-500/20" : "border-slate-200 text-slate-700 hover:border-brand-500 hover:text-brand-700"}`}
              onClick={() => { setEmail(em); setPassword(pw); setError(""); setGoogleAccount(false); }}>
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-center text-xs text-slate-400">
          Fills the email and password above — then press Log In.
        </p>
      </div>

      <p className="mt-7 text-center text-sm text-slate-500">
        New to ShebaCare?{" "}
        <Link href="/register" className="font-bold text-brand-700 hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return <Suspense fallback={<Loading />}><LoginForm /></Suspense>;
}
