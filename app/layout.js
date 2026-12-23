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
              <nav className="flex flex-wrap justify-center gap-x-4 gap-y-1">
              <Link href="/doctors" className="hover:text-brand-700">Doctors</Link>
              <Link href="/specialties" className="hover:text-brand-700">Specialties</Link>
              <Link href="/offers" className="hover:text-brand-700">Offers</Link>
              <Link href="/faq" className="hover:text-brand-700">FAQ</Link>
              <Link href="/how-it-works" className="hover:text-brand-700">How it Works</Link>
              <Link href="/about" className="hover:text-brand-700">About</Link>
              <Link href="/contact" className="hover:text-brand-700">Contact</Link>
            </nav>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
