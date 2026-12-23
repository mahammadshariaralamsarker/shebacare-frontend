"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, unwrap } from "@/lib/api";
import { Loading } from "@/components/ui";

function SuccessContent() {
  const params = useSearchParams();
  const sessionId = params.get("session_id") || params.get("sessionId");
  const [state, setState] = useState("verifying"); // verifying | ok | failed
  const [message, setMessage] = useState("");
  const called = useRef(false);

  useEffect(() => {
    // React StrictMode runs effects twice in dev; verify only once.
    if (called.current) return;
    called.current = true;
    if (!sessionId) {
      setState("failed");
      setMessage("No payment session was found in the URL.");
      return;
    }
    // Never trust the redirect alone: the backend re-checks the session
    // with Stripe and only then marks the appointment as paid.
    api("/api/payments/verify", { method: "POST", body: { sessionId } })
      .then((res) => {
        setState("ok");
        setMessage(unwrap(res)?.message || res?.message || "Your payment is confirmed.");
      })
      .catch((e) => {
        setState("failed");
        setMessage(e.message);
      });
  }, [sessionId]);

  if (state === "verifying") {
    return <div className="container-x py-16"><Loading text="Verifying your payment with the server..." /></div>;
  }
  return (
    <div className="container-x flex justify-center py-16">
      <div className="card w-full max-w-md text-center">
        <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold ${state === "ok" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
          {state === "ok" ? "✓" : "!"}
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          {state === "ok" ? "Payment Successful" : "Payment Not Verified"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">{message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/my-appointments" className="btn">Go to My Appointments</Link>
          <Link href="/doctors" className="btn-outline">Find a Doctor</Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return <Suspense fallback={<Loading />}><SuccessContent /></Suspense>;
}
