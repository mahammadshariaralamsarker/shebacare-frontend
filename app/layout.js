import "./globals.css";
import { AuthProvider } from "@/lib/auth";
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
              <p>Patient · Doctor · Admin</p>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
