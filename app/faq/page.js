"use client";
import { useState } from "react";
import Link from "next/link";

const FAQS = [
  ["How do I book an appointment?", "Create a free account (or log in with Google), find a doctor from the list, open the profile, choose a date and time slot, fill in the patient details and confirm. You can then pay online to complete the booking."],
  ["Can the same time slot be booked by two patients?", "No. ShebaCare checks existing bookings on the server before saving, so a doctor's slot can only be taken by one patient. If a slot is already taken, you will be asked to pick another time."],
  ["How does payment work?", "After booking, you are taken to a secure Stripe checkout. Once payment succeeds, it is verified on the server and marked as paid against your appointment. You can see the payment status in your patient dashboard."],
  ["Which payment methods can I use?", "Payment is taken through Stripe checkout, so you can pay with the cards and payment options Stripe shows you at checkout. ShebaCare never sees or stores your card details."],
  ["How do I use a promo code or offer?", "Copy a code from the Offers page, then enter it while booking your appointment. The discount is calculated on the appointment fee before you pay, so you can check the final amount at checkout. Codes may have an expiry date, so use them before they run out."],
  ["What patient information do I need to give?", "Patient name and phone number are required. Age, gender, address/area, reference (how you heard about the doctor) and the reason or symptoms help the doctor prepare."],
  ["How will I know my appointment is confirmed?", "Log in and open your patient dashboard. Every appointment shows its current status — pending, confirmed, completed or cancelled — with doctor, date, time and payment status."],
  ["Can I cancel or change my appointment?", "If you cannot attend, cancel as early as possible from your patient dashboard (or contact us) so the slot can be given to another patient. To change the time, cancel the old booking and book a new slot with the doctor."],
  ["What happens if the doctor declines or cancels?", "Your appointment status will show as cancelled in your dashboard, and you can book another slot or choose a different doctor. If you have already paid for a cancelled appointment, contact us through the Contact page so the team can help you."],
  ["Do I need an account to browse doctors?", "No. Anyone can browse doctors, specialties and offers. You only need a free account when you are ready to book an appointment."],
  ["I am a doctor. How do I join?", "Register an account and contact the admin to get a doctor profile with your specialty, fee, experience and available days. Once listed, patients can find and book you from the Doctors page, and you manage requests from your doctor panel."],
  ["How do I contact ShebaCare?", "Use the Contact page to send a message — it goes straight to the admin inbox, and the team replies to your email. For emergencies, please contact your nearest hospital or emergency service immediately; ShebaCare is for scheduled appointments."],
];

export default function FaqPage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-x py-12 sm:py-16">
          <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-50">
            ShebaCare FAQ
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Frequently asked questions</h1>
          <p className="mt-3 max-w-2xl text-brand-50/90">
            Booking, payment, promo codes, cancellation and joining as a doctor — answers to the
            questions patients ask most.
          </p>
        </div>
      </section>

      <section className="container-x py-10">
        <div className="mx-auto max-w-3xl space-y-3">
          {FAQS.map(([q, a], i) => (
            <div key={q} className="card !p-0 overflow-hidden">
              <button className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left font-semibold text-slate-800"
                onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}>
                {q}<span className="text-brand-600">{openFaq === i ? "−" : "+"}</span>
              </button>
              {openFaq === i && <p className="border-t border-slate-100 px-5 py-4 text-sm text-slate-500">{a}</p>}
            </div>
          ))}
        </div>

        <div className="mx-auto mt-10 max-w-3xl rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 px-6 py-10 text-center text-white">
          <h2 className="text-2xl font-extrabold">Still have a question?</h2>
          <p className="mx-auto mt-2 max-w-lg text-brand-50/90">
            Book your appointment, grab a promo code, or message the ShebaCare team.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/doctors" className="btn bg-white !text-brand-900 hover:bg-brand-50">Find a Doctor</Link>
            <Link href="/offers" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">View Offers</Link>
            <Link href="/contact" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">Contact Us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
