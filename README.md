# ShebaCare — Doctor Appointment Booking (Frontend)

## Problem

Booking a doctor in Bangladesh usually means phone calls, uncertain serials, and
no clear idea of the fee or available time. **ShebaCare** fixes that: patients
browse doctors, pick a real time slot, pay online, and the doctor confirms or
declines — with every step visible in a dashboard.

## Roles

| Role | What they can do |
| --- | --- |
| **Patient** | Browse/search doctors, book a slot, pay online (Stripe sandbox), cancel/delete own appointments, see payment status |
| **Doctor** | Create/edit/delete own public profile, approve / complete / cancel appointment requests |
| **Admin** | See platform stats, view all users, change a user's role, block/unblock users, view all appointments and all payments |

After login each role lands on its own dashboard (`/dashboard`,
`/dashboard/doctor`, `/dashboard/admin`) with its own menu and data.

## Features

- Home page with hero + doctor listing: **server-side search, specialty filter,
  sort (fee / experience / newest) and pagination** via API query params
- Doctor details page with booking form (date, time slot, reason) and
  client-side validation; logged-out users are sent to login and brought back
- Email/password **and Google login** (Google Identity Services)
- Private routes with redirect-back (`/login?next=/doctors/123`)
- Full CRUD from the UI: doctor profiles (doctor) and appointments (patient)
- Stripe checkout flow: book → pay → server verifies the session on the
  success page before the appointment counts as paid
- Appointment status flow: `PENDING → APPROVED → COMPLETED` (or `CANCELLED`),
  plus `UNPAID / PAID` payment status
- Responsive layout (mobile / tablet / desktop) with loading, empty and
  error states on every data page

## Tech stack

- **Next.js 14** (App Router, plain JavaScript — no TypeScript)
- **React 18**, **Tailwind CSS 3**
- Talks to a separate **NestJS (on Express) + PostgreSQL + Prisma** backend over REST
- Payments: **Stripe Checkout** (sandbox), verified on the server

## Live links

- Live client: _TODO — add deployed URL here_
- Live server: _TODO — add deployed API URL here_
- Backend repo: _TODO — add GitHub link here_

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
  page.js                  Home: hero + doctor listing
  doctors/[id]/page.js     Doctor details + booking form
  login/  register/        Auth pages (email/password + Google)
  dashboard/page.js        Patient dashboard
  dashboard/doctor/page.js Doctor dashboard + profile CRUD
  dashboard/admin/page.js  Admin dashboard
  payment/success|cancel   Stripe return pages (success verifies server-side)
components/
  Navbar.js  DoctorCard.js  AppointmentCard.js
  PrivateRoute.js          Route guard with ?next= redirect-back
  GoogleButton.js  ui.js   Loading / empty / error / badges / stat cards
lib/
  api.js                   Fetch wrapper: base URL, JWT header, error handling
  auth.js                  Auth context (restore session via GET /api/auth/me)
```
