import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import Link from "next/link";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "ShebaCare — Book a Doctor Appointment",
  description: "Find doctors, book a time slot, pay online and track your appointment.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main className="min-h-[70vh]">{children}</main>
          <footer className="mt-16 border-t border-slate-200 bg-white py-8">
            <div className="container-x flex flex-col items-center justify-between gap-2 text-sm text-slate-500 sm:flex-row">
              <p><span className="font-bold text-slate-800">ShebaCare</span> — doctor appointments, made simple.</p>
              <nav className="flex gap-4">
              <Link href="/about" className="hover:text-brand-700">About</Link>
              <Link href="/contact" className="hover:text-brand-700">Contact</Link>
              <span>Patient · Doctor · Admin</span>
            </nav>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
