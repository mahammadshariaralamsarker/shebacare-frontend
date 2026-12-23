"use client";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";

// Google Identity Services button. Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID.
// Flow: Google gives us a signed credential (ID token) in the browser,
// we send it to our backend, the backend verifies it with Google and
// returns our own JWT. The frontend never trusts the credential itself.
export default function GoogleButton({ onDone, highlight = false }) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const ref = useRef(null);
  const [error, setError] = useState("");
  const { googleLogin } = useAuth();

  useEffect(() => {
    if (!clientId) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      window.google?.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            const user = await googleLogin(response.credential);
            onDone(user);
          } catch (e) {
            setError(e.message);
          }
        },
      });
      if (ref.current) {
        // locale "en" forces English button text ("Continue with Google")
        // regardless of the visitor's Google account language.
        const width = Math.max(240, Math.min(400, ref.current.parentElement?.clientWidth || 360));
        window.google?.accounts.id.renderButton(ref.current, {
          theme: "outline", size: "large", width, text: "continue_with",
          shape: "rectangular", logo_alignment: "center", locale: "en",
        });
      }
    };
    document.body.appendChild(script);
    return () => { script.remove(); };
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
