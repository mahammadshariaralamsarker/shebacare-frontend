"use client";
import { useRef, useState } from "react";
import Link from "next/link";

/* Production auth layout: brand panel (left) + form card (right).
   Mobile: compact brand strip on top, form below. Pure presentation —
   all auth logic stays in the pages. */

const TRUST = [
  ["Verified doctors", "Every doctor profile is reviewed before it goes live."],
  ["Secure online payment", "Pay by card through Stripe. No cash, no queue."],
  ["No double booking", "A time slot can only be booked once — guaranteed."],
];

function Logo({ light = false }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <span className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-lg ${light ? "bg-white text-brand-700" : "bg-brand-600 text-white"}`}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M12 21s-7.5-4.7-10-9.3C.4 8.6 2.3 5 5.8 5c2 0 3.4 1.1 4.2 2.4h4C14.8 6.1 16.2 5 18.2 5c3.5 0 5.4 3.6 3.8 6.7C19.5 16.3 12 21 12 21Z" opacity=".25" />
          <path d="M11 7h2v3h3v2h-3v3h-2v-3H8v-2h3V7Z" />
        </svg>
      </span>
      <span className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
        Sheba<span className={light ? "text-emerald-200" : "text-brand-600"}>Care</span>
      </span>
    </Link>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-teal-500 lg:flex lg:flex-col lg:justify-between lg:p-10">
      {/* decorative glows + dot grid */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-teal-200/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:22px_22px]" />

      <div className="relative">
        <Logo light />
        <h2 className="mt-12 max-w-sm text-4xl font-extrabold leading-[1.12] tracking-tight text-white">
          Your doctor, one tap away.
        </h2>
        <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-emerald-50/90">
          Find a specialist, pick a time that suits you, and pay online —
          all in under two minutes.
        </p>

        <ul className="mt-10 space-y-5">
          {TRUST.map(([title, text]) => (
            <li key={title} className="flex gap-3.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-emerald-100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4L19 7" /></svg>
              </span>
              <span>
                <span className="block text-sm font-bold text-white">{title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-emerald-50/80">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* floating appointment card */}
      <div className="relative mt-12">
        <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/25 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2.5">
              {["AR", "SK", "NH"].map((n, i) => (
                <span key={n} className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ring-2 ring-brand-700 ${["bg-emerald-200 text-brand-900", "bg-teal-100 text-teal-900", "bg-white text-brand-800"][i]}`}>{n}</span>
              ))}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug text-white">Specialists across 6 departments</p>
              <p className="text-xs text-emerald-50/80">Cardiology · Neurology · Pediatrics · and more</p>
            </div>
            <span className="ml-auto shrink-0 rounded-full bg-emerald-400/20 px-2.5 py-1 text-[11px] font-bold text-emerald-100 ring-1 ring-emerald-300/40">
              ● Available today
            </span>
          </div>
        </div>
        <p className="mt-5 text-xs text-emerald-50/60">Protected by email OTP verification and encrypted payments.</p>
      </div>
    </aside>
  );
}

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="container-x py-6 sm:py-10 lg:py-12">
      <div className="auth-fade-up mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_24px_70px_-24px_rgba(6,63,51,0.35)] lg:grid-cols-[1.02fr_1fr]">
        <BrandPanel />
        <section className="min-w-0 px-5 py-8 sm:px-10 sm:py-10">
          {/* mobile brand strip */}
          <div className="mb-7 lg:hidden">
            <Logo />
            <p className="mt-3 text-sm text-slate-500">Your doctor, one tap away.</p>
          </div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm leading-relaxed text-slate-500">{subtitle}</p>}
          {children}
        </section>
      </div>
      <p className="mx-auto mt-5 max-w-5xl text-center text-xs text-slate-400">
        By continuing you agree to ShebaCare&apos;s terms of service and privacy policy.
      </p>
    </div>
  );
}

/* ---------- shared form pieces ---------- */

const ICONS = {
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-7 2-7 4.5V20h14v-1.5C19 16 16 14 12 14Z" />,
  mail: <path d="M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm8 6.4L4.6 7h14.8L12 12.4Z" />,
  phone: <path d="M6.6 3h3l1.5 4.5-2 1.5a12 12 0 0 0 5.9 5.9l1.5-2L21 14.4v3A2.6 2.6 0 0 1 18.3 20 16.5 16.5 0 0 1 4 5.7 2.6 2.6 0 0 1 6.6 3Z" />,
  lock: <path d="M12 3a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1V8a5 5 0 0 0-5-5Zm-3 8V8a3 3 0 1 1 6 0v3H9Z" />,
};

function FieldIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"
      className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 fill-slate-400 transition-colors group-focus-within:fill-brand-600">
      {ICONS[name]}
    </svg>
  );
}

const inputCls =
  "w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50/60 py-3 pl-11 pr-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 outline-none transition hover:border-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15 disabled:opacity-60";

export function Field({ label, icon, hint, ...props }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor={props.id}>{label}</label>
      <div className="group relative">
        {icon && <FieldIcon name={icon} />}
        <input {...props} className={inputCls} />
      </div>
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function PasswordField({ label, hint, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor={props.id}>{label}</label>
      <div className="group relative">
        <FieldIcon name="lock" />
        <input {...props} type={show ? "text" : "password"} className={`${inputCls} pr-12`} />
        <button type="button" tabIndex={-1} onClick={() => setShow(!show)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-400 transition hover:bg-slate-100 hover:text-brand-700">
          {show ? "HIDE" : "SHOW"}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function PasswordStrength({ value }) {
  if (!value) return null;
  let score = 0;
  if (value.length >= 6) score++;
  if (value.length >= 10) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  const label = ["Very weak", "Weak", "Okay", "Good", "Strong", "Excellent"][score];
  const bar = ["bg-red-500", "bg-red-400", "bg-amber-400", "bg-lime-500", "bg-emerald-500", "bg-brand-600"][score];
  return (
    <div className="mt-2 flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i < score ? bar : "bg-slate-200"}`} />
        ))}
      </div>
      <span className="text-xs font-semibold text-slate-500">{label}</span>
    </div>
  );
}

/* 6-box OTP entry: auto-advance, backspace to previous, paste fills all. */
export function OtpInput({ value, onChange, disabled }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, " ").slice(0, 6).split("");

  function setDigit(i, d) {
    const arr = value.padEnd(6, " ").slice(0, 6).split("");
    arr[i] = d || " ";
    onChange(arr.join("").replace(/ /g, ""));
  }
  function handleChange(i, e) {
    const d = e.target.value.replace(/\D/g, "");
    if (!d) return setDigit(i, "");
    if (d.length > 1) { // paste / autofill
      onChange(d.slice(0, 6));
      refs.current[Math.min(d.length, 5)]?.focus();
      return;
    }
    setDigit(i, d);
    if (i < 5) refs.current[i + 1]?.focus();
  }
  function handleKey(i, e) {
    if (e.key === "Backspace" && !digits[i].trim() && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
  }
  return (
    <div className="flex justify-between gap-2 sm:gap-3" role="group" aria-label="6-digit verification code">
      {digits.map((d, i) => (
        <input key={i} ref={(el) => (refs.current[i] = el)}
          value={d.trim()} disabled={disabled} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`} placeholder="·"
          onChange={(e) => handleChange(i, e)} onKeyDown={(e) => handleKey(i, e)}
          onFocus={(e) => e.target.select()}
          className={`h-14 w-full min-w-0 rounded-xl border text-center text-2xl font-extrabold text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:opacity-60 ${d.trim() ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-slate-50/60 hover:border-slate-400"}`} />
      ))}
    </div>
  );
}

export function SubmitButton({ busy, busyText, children }) {
  return (
    <button disabled={busy}
      className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-brand-600/25 transition hover:from-brand-700 hover:to-brand-600 hover:shadow-brand-600/35 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none">
      {busy && (
        <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity=".25" />
          <path d="M22 12a10 10 0 0 0-10-10v3a7 7 0 0 1 7 7h3Z" fill="currentColor" />
        </svg>
      )}
      {busy ? busyText : children}
    </button>
  );
}

export function Alert({ tone = "error", children }) {
  if (!children) return null;
  const styles = {
    error: "border-red-200 bg-red-50 text-red-700",
    warn: "border-amber-200 bg-amber-50 text-amber-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  }[tone];
  return (
    <p role="alert" className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed ${styles}`}>
      <svg viewBox="0 0 24 24" className="mt-0.5 h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {tone === "success" ? <path d="m5 13 4 4L19 7" /> : <><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.5" /></>}
      </svg>
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

export function Divider({ children }) {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-slate-400">
      <span className="h-px flex-1 bg-slate-200" /> {children} <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

export function StepIndicator({ step, labels }) {
  return (
    <ol className="mt-6 flex items-center gap-2" aria-label={`Step ${step} of ${labels.length}`}>
      {labels.map((label, i) => {
        const n = i + 1;
        const done = n < step, active = n === step;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${done ? "bg-brand-600 text-white" : active ? "bg-brand-600 text-white ring-4 ring-brand-500/20" : "bg-slate-100 text-slate-400"}`}>
              {done ? "✓" : n}
            </span>
            <span className={`hidden text-xs font-semibold sm:block ${active ? "text-slate-800" : "text-slate-400"}`}>{label}</span>
            {n < labels.length && <span className={`h-0.5 flex-1 rounded ${done ? "bg-brand-500" : "bg-slate-200"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
