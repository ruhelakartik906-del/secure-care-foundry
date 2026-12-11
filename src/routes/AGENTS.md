# Admin routes (`admin.*.tsx`)

- `/admin/*` is a client-only section (`ssr: false`) using the browser backend client with RLS, because static hosts have no server; `/admin` is prerendered only as an empty shell (X-TSS_SHELL header) and Apache/Vercel rewrite every `/admin/*` path to it.
- Admin route files import the backend client and `src/lib/admin/*` dynamically inside `beforeLoad`/`loader` (static imports only for component code), so public pages never preload the backend client.
- Admin access is decided by `user_roles` (guard in `admin._panel.tsx`, enforced again by RLS); sign-up is restricted by triggers on `auth.users`, never by client code.
- Enquiry validation, forced `new` status and the ad-hoc rate limit live in the `guard_enquiry_insert` trigger; status changes and soft deletes are logged to `admin_activity` by `log_enquiry_change`.
