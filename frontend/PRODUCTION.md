# BUS JATRA production setup

## Required environment variables

Copy `.env.example` into your deployment provider's environment settings. Never
commit the resulting file.

- `MONGODB_URI`: MongoDB Atlas connection string (include the database name).
- `BETTER_AUTH_SECRET`: long random secret, different per environment.
- `BETTER_AUTH_URL`: public HTTPS URL of this Next.js app; SSLCommerz callback
  URLs are derived from it. **Production:** `https://bus-jatra.onrender.com`
- `NEXT_PUBLIC_APP_URL`: same public URL, used by the browser auth client.
  **Production:** `https://bus-jatra.onrender.com`
- `ADMIN_EMAILS`: comma-separated server-side allowlist for Super Admins.
- `ADMIN_SETUP_TOKEN`: one-time bootstrap token required to create the first
  Super Admin account. Remove or rotate it after setup; further admins can be
  created by an authenticated Super Admin without the token.

Optional:
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: both are needed to enable
  Google login; email/password works without them.
- `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_SANDBOX`
  (default `true`): required to enable online ticket payments. Online checkout
  returns `503 "Online payment is not configured yet"` until these are set;
  counter cash sales continue to work.

## First-time Super Admin bootstrap

1. Set `ADMIN_EMAILS` to your owner email and set a strong `ADMIN_SETUP_TOKEN`.
2. Visit `/admin/signup` and register using that exact email, a password (min 8
   characters), and the `ADMIN_SETUP_TOKEN`.
3. Sign in at `/admin/login`. The account now has full Super Admin authority.
4. Remove `ADMIN_SETUP_TOKEN` from the environment (or rotate it) for safety.

Public `/signup` only creates passenger accounts. Better Auth's
`databaseHooks.user.create.before` rejects any public or social signup using an
`ADMIN_EMAILS` address outside the server-side bootstrap endpoint, so the public
cannot claim privileged identities.

## Counter staff provisioning

1. As Super Admin, open `/admin/counter-staff` (or `POST /api/admin/counter-staff`)
   and create a staff record with `email`, `name`, and `counterId`.
2. The staff member registers the same email at `/signup` and signs in at `/login`.
3. Counter staff can only view and sell under their own `soldBy` account and
   cannot access admin routes, settings, route/payment data, or other staff sales.
4. Deactivate a staff member at `/admin/counter-staff` to revoke counter access
   immediately.

## SSLCommerz sandbox setup

1. Create a sandbox merchant account at `https://sandbox.sslcommerz.com` and
   obtain the Store ID and Store Password.
2. Set `SSLCOMMERZ_IS_SANDBOX=true` with those sandbox credentials.
3. In the SSLCommerz merchant panel, whitelist the app origin and these callback
   URLs (using your `BETTER_AUTH_URL`):
   - `POST /api/payments/sslcommerz/success`
   - `POST /api/payments/sslcommerz/fail`
   - `POST /api/payments/sslcommerz/cancel`
   - `POST /api/payments/sslcommerz/ipn`
4. Sandbox test cards and merchant panel instructions are available in the
   SSLCommerz developer documentation (`https://developer.sslcommerz.com/doc/v4/`).
5. Every checkout creates a distinct `Payment` transaction. A ticket is confirmed
   only after `validator/api/validationserverAPI.php` returns `VALID` with matching
   `tran_id` and `amount`, followed by an atomic `initiated -> validated` update.
   IPN and success callbacks are idempotent. No fake payment success is possible.
6. For production, set `SSLCOMMERZ_IS_SANDBOX=false` and use live merchant
   credentials. Online refunds are recorded as `pending` in `/admin/monitoring`
   for manual processing in the SSLCommerz panel (no fake gateway refunds).

## Render deployment

Live production URL: `https://bus-jatra.onrender.com`

`render.yaml` is included. Create/connect a Web Service from this repository,
confirm the Node runtime, and populate the secret environment variables in
Render's Environment page. Set:

- `BETTER_AUTH_URL=https://bus-jatra.onrender.com`
- `NEXT_PUBLIC_APP_URL=https://bus-jatra.onrender.com`

Health check: `GET https://bus-jatra.onrender.com/api/health` (returns app + DB status).

## Security implemented

- Better Auth remains the single authentication system.
- Super Admin is the highest authority: `ADMIN_EMAILS` and active `admin`
  `UserRole` records are checked server-side on every privileged endpoint;
  public signup can never create a privileged role.
- All admin mutation APIs require a valid Better Auth session and admin role,
  and write audit logs to MongoDB.
- Counter staff APIs are scoped to the authenticated staff member's own `soldBy`
  sales, with no access to global routes, payment credentials, admin accounts,
  or settings.
- Public route/stoppage/trip reads only return active, verified data.
- Seat safety: unique `{ tripId, seatLabel }` index, atomic conditional seat
  claiming, token-scoped confirmation, timed hold expiry, and seat release on
  payment failure, cancellation, or trip cancellation.
- Payment safety: gateway-side validation, per-attempt transaction records,
  amount verification, atomic idempotent confirmation, and honest pending refunds.
- MongoDB and auth secrets are read from environment variables only.

## Runtime policy

Super Admins can configure seat hold minutes, booking cutoff, cancellation
cutoff, full-refund hours, support contacts, and maintenance mode from
`/admin/settings`. These values are persisted in MongoDB (`SystemSetting`) and
applied by the booking, cancellation, and help APIs.
