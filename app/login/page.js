"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { dashboardFor } from "@/lib/api";
import GoogleButton from "@/components/GoogleButton";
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
    <div className="container-x flex justify-center py-12">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500">Login to book and manage your appointments.</p>
        <div className="mt-6">
          <GoogleButton onDone={go} highlight={googleAccount} />
          <p className="mt-2 text-center text-xs text-slate-500">Have a Google account? Continue with Google — no password needed. Already have a password account with this email? Google will log into that same account, no duplicate will be created.</p>
        </div>
        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" /> or log in with email <span className="h-px flex-1 bg-slate-200" />
        </div>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" autoComplete="email"
              placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" type="password" className="input" autoComplete="current-password"
              placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p className={`rounded-lg px-3 py-2 text-sm ${googleAccount ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"}`}>{error}{googleAccount && " Use the highlighted Google button above."}</p>}
          <button className="btn-ghost w-full border border-slate-300" disabled={submitting}>{submitting ? "Logging in..." : "Log In with Email"}</button>
          <p className="text-right text-sm">
            <Link href="/forgot-password" className="font-semibold text-brand-700 hover:underline">Forgot password?</Link>
          </p>
        </form>
        <div className="mt-6 rounded-lg bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-500">DEMO LOGIN (ONE CLICK)</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[["Admin","admin@sheba.test","Admin123!"],["Doctor","doctor@sheba.test","Doctor123!"],["Patient","patient@sheba.test","Patient123!"]].map(([label,em,pw]) => (
              <button key={label} type="button" disabled={submitting} className="btn-ghost text-sm"
                onClick={async () => { setSubmitting(true); setError(""); try { go(await login(em, pw)); } catch (err) { setError(err.message); } finally { setSubmitting(false); } }}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          New to ShebaCare? <Link href="/register" className="font-semibold text-brand-700 hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return <Suspense fallback={<Loading />}><LoginForm /></Suspense>;
}
