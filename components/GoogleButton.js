"use client";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";

// Google Identity Services button. Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID.
// Flow: Google gives us a signed credential (ID token) in the browser,
// we send it to our backend, the backend verifies it with Google and
// returns our own JWT. The frontend never trusts the credential itself.
//
// GSI must be initialised ONCE per page: calling initialize() again (React
// strict-mode double effects, remounts, login<->register navigation) logs
// "[GSI_LOGGER]: google.accounts.id.initialize() is called multiple times".
// So the script load + initialize live in module singletons, and the
// one-time callback dispatches to whichever button is currently mounted.
let gsiScriptPromise = null;
let gsiInitializedFor = null;
let activeHandler = null;

function loadGsiScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiScriptPromise) {
    gsiScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => { gsiScriptPromise = null; reject(new Error("Google sign-in failed to load")); };
      document.body.appendChild(script);
    });
  }
  return gsiScriptPromise;
}

export default function GoogleButton({ onDone, highlight = false }) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const ref = useRef(null);
  const [error, setError] = useState("");
  const { googleLogin } = useAuth();
  const handlerRef = useRef(null);
  handlerRef.current = async (credential) => {
    try {
      const user = await googleLogin(credential);
      onDone(user);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    activeHandler = handlerRef;
    loadGsiScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return;
        if (gsiInitializedFor !== clientId) {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => activeHandler?.current?.(response.credential),
          });
          gsiInitializedFor = clientId;
        }
        if (ref.current) {
          ref.current.innerHTML = "";
          // locale "en" forces English button text ("Continue with Google")
          // regardless of the visitor's Google account language.
          const width = Math.max(240, Math.min(400, ref.current.parentElement?.clientWidth || 360));
          window.google.accounts.id.renderButton(ref.current, {
            theme: "outline", size: "large", width, text: "continue_with",
            shape: "rectangular", logo_alignment: "center", locale: "en",
          });
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => {
      cancelled = true;
      if (activeHandler === handlerRef) activeHandler = null;
      if (ref.current) ref.current.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  if (!clientId) {
    return (
      <p className="rounded-lg bg-slate-50 px-3 py-2 text-center text-xs text-slate-500">
        Google login is not configured yet (set NEXT_PUBLIC_GOOGLE_CLIENT_ID).
      </p>
    );
  }
  return (
    <div className={`flex w-full flex-col items-center gap-2 rounded-2xl p-1.5 transition ${highlight ? "bg-brand-50 ring-4 ring-brand-500 animate-pulse" : ""}`}>
      <div ref={ref} />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
