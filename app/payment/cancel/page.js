import Link from "next/link";

export const metadata = { title: "Payment Cancelled — ShebaCare" };

export default function PaymentCancelPage() {
  return (
    <div className="container-x flex justify-center py-16">
      <div className="card w-full max-w-md text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-2xl font-bold text-amber-700">!</span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Payment Cancelled</h1>
        <p className="mt-2 text-sm text-slate-500">
          No money was charged. Your appointment is still saved as unpaid —
          you can pay any time from your dashboard.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/my-appointments" className="btn">Go to My Appointments</Link>
          <Link href="/doctors" className="btn-outline">Find a Doctor</Link>
        </div>
      </div>
    </div>
  );
}
