# ShebaCare — Doctor Appointment Booking (Frontend)

## Problem

Booking a doctor in Bangladesh usually means phone calls, uncertain serials, and
no clear idea of the fee or available time. **ShebaCare** fixes that: patients
browse doctors, pick a real time slot, pay online, and the doctor confirms or
declines — with every step visible in a dashboard.

## Roles

| Role | What they can do |
| --- | --- |
| **Patient** | Browse/search doctors, book a slot with a promo code, pay online (Stripe sandbox), cancel/delete own appointments, see payment status and full payment history |
| **Doctor** | Create/edit/delete own public profile, approve / complete / cancel appointment requests, see earnings summary (total, this month, recent transactions) |
| **Admin** | Overview stats + appointments by status, Payments Ledger (income today/month/total, refunded, pending, per-doctor earnings, searchable/filterable transactions, refund-status control), users (role + block/unblock), doctors (feature/approve), offers & notices CRUD, mail follow-up (tomorrow / unpaid / completed, English templates), appointments, payments, newsletter + contact inbox |

After login each role lands on its own dashboard (`/dashboard`,
`/dashboard/doctor`, `/dashboard/admin`) with its own menu and data.

## Features

- Home page with hero + doctor listing: **server-side search, specialty filter,
  sort (fee / experience / newest) and pagination** via API query params
- Home **notices strip**, **Offers & Promotions** (copy-code promo cards,
  `SHEBA20` / `FIRST10` / `HEALTH15` fallback if the API is empty/down),
  everyday **health tips** (general information, no medical claims),
  clearly labelled **demo testimonials**, and a **newsletter subscribe** form
- **About** (`/about`) and **Contact** (`/contact`, posts to the admin inbox)
  pages, linked from the navbar and footer
- **Promo codes at booking**: Apply validates the code against the API and
  shows fee / discount / final amount before confirming; the code is sent
  with the booking and stored on the appointment
- Doctor details page with booking form (date, time slot, reason) and
  client-side validation; logged-out users are sent to login and brought back
- Email/password **and Google login** (Google Identity Services)
- Private routes with redirect-back (`/login?next=/doctors/123`)
- Full CRUD from the UI: doctor profiles (doctor) and appointments (patient)
- Stripe checkout flow: book → pay → server verifies the session on the
  success page before the appointment counts as paid
- Appointment status flow: `PENDING → APPROVED → COMPLETED` (or `CANCELLED`),
  plus `UNPAID / PAID` payment status; appointment cards also show amount,
  discount, promo code, payment method, paid date and refund status
- Patient **Payment History** (total paid, total discount saved, transaction
  table) and doctor **Earnings** (total, this month, paid count, recent
  transactions) from the role-scoped `GET /api/payments/my`
- Admin **Payments Ledger** with per-doctor earnings and refund control,
  **offers/notices CRUD**, **doctor feature/approve toggles**, and
  **mail follow-up** lists with one-click `mailto:` (prefilled English
  subject/body), copy-template and WhatsApp/call shortcuts
- Responsive layout (mobile / tablet / desktop) with loading, empty and
  error states on every data page

## Tech stack

- **Next.js 14** (App Router, plain JavaScript — no TypeScript)
- **React 18**, **Tailwind CSS 3**
- Talks to a separate **NestJS (on Express) + PostgreSQL + Prisma** backend over REST
- Payments: **Stripe Checkout** (sandbox), verified on the server

## Live links

- Live client: https://shebacare-frontend.vercel.app
- Live server: https://shebacare-backend.onrender.com (Swagger: https://shebacare-backend.onrender.com/api/docs)
- Backend repo: https://github.com/mahammadshariaralamsarker/shebacare-backend

## Test logins

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@sheba.test` | `Admin123!` |
| Doctor | `doctor@sheba.test` | `Doctor123!` |
| Patient | `patient@sheba.test` | `Patient123!` |

## Where the token is stored, and why

The backend issues a **JWT** on login/register/Google login. The frontend
stores it in **`localStorage`** (key `sheba_token`) and sends it as
`Authorization: Bearer <token>` on every API call (`lib/api.js`).

Why localStorage: the frontend and backend are deployed on different domains,
so a cookie would need cross-site cookie configuration (`SameSite=None`,
HTTPS, CORS credentials) to work at all. localStorage keeps this simple and
works with any API host. The trade-off is that localStorage is readable by
JavaScript, so an XSS bug could steal the token — which is why the app never
renders unsanitised HTML, the token has a server-side expiry, and the backend
re-checks the user's role on **every** private API (the frontend hiding a
button is only UX, never security). For a production app with same-domain
deployment, an `httpOnly` cookie would be the stronger choice.

## One design decision

**All listing logic (search, filter, sort, pagination) lives on the server.**
The home page only sends `?search=&specialty=&sort=&page=&limit=` and renders
what comes back. This keeps the page fast when there are thousands of doctors
(the browser downloads one page, not the whole table), keeps a single source
of truth for ordering, and is the same pattern real marketplaces use. The
small cost — a network request per filter change — is softened with a 350 ms
debounce on the search box.

## How to run locally

```bash
# 1. Start the backend first (separate repo), default http://localhost:5000
# 2. Install and run the frontend
npm install
cp .env.example .env.local   # adjust values if needed
npm run dev                  # http://localhost:3000
```

Environment variables (see `.env.example`):

| Variable | Meaning |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL, default `http://localhost:5000` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth Web Client ID (optional; without it the Google button shows a "not configured" note) |

Production build:

```bash
npm run build
npm start
```

## Project structure

```
app/
  page.js                  Home: hero, notices, doctors, offers, health tips, demo testimonials, newsletter
  about/page.js            About ShebaCare
  contact/page.js          Contact form (POST /api/contact) + contact info
  doctors/[id]/page.js     Doctor details + booking form with promo code
  login/  register/        Auth pages (email/password + Google)
  dashboard/page.js        Patient dashboard + payment history
  dashboard/doctor/page.js Doctor dashboard + profile CRUD + earnings
  dashboard/admin/page.js  Admin: overview, ledger, users, doctors, offers, notices, follow-up, appointments, payments, inbox
  payment/success|cancel   Stripe return pages (success verifies server-side)
components/
  Navbar.js  DoctorCard.js  AppointmentCard.js
  PrivateRoute.js          Route guard with ?next= redirect-back
  GoogleButton.js  ui.js   Loading / empty / error / badges / stat cards
lib/
  api.js                   Fetch wrapper: base URL, JWT header, error handling
  auth.js                  Auth context (restore session via GET /api/auth/me)
```

## Upgrade: OTP registration + forgot password
- `/register` is now 2 steps: form (name/email/phone/password) -> backend
  emails a 6-digit OTP -> enter code (resend button with 60s timer) ->
  account created and logged in. Mail status / dev-mode OTP is shown on page.
- `/forgot-password`: email -> OTP + new password -> back to `/login`.
  Linked from the login page ("Forgot password?").
- Google login unchanged (Google already verified the mailbox).
