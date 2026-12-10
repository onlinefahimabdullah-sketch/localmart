# LocalMart Production Setup

This repository targets a **single-vendor** store. Do not enable seller/vendor onboarding or multi-vendor payouts.

## 1. Environment variables

Create `.env.local` in the project root (never commit it):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Use the project URL and publishable/anon key from Supabase Project Settings → API. Never put the service-role key in a browser-exposed variable.

## 2. Apply database migrations

In Supabase → SQL Editor, apply the repository migrations in filename order:

1. `202612100001_customer_auth_profile.sql`
2. `202612100002_function_execute_permissions.sql`
3. `202612100003_atomic_admin_operations.sql`
4. `202612100004_customer_order_email.sql`

These migrations assume the existing LocalMart tables, policies, and base functions described in the project database setup already exist. Take a database backup before applying them to production. Do not drop or recreate existing tables.

After applying, verify that these functions exist:
- `public.is_store_admin()`
- `public.get_admin_dashboard_stats()`
- `public.create_customer_order(text,text,text,text,text,jsonb)`
- `public.admin_adjust_product_stock(bigint,text,integer,text)`
- `public.admin_update_payment_status(bigint,text)`
- `public.set_customer_order_email(bigint,text)`

## 3. Supabase Auth configuration

In Authentication → URL Configuration:
- Set Site URL to the production website origin.
- Add `http://localhost:3000/auth/callback` to Redirect URLs for local testing.
- Add `https://YOUR_DOMAIN/auth/callback` for production after the domain is configured.

Configure an email provider/SMTP service and test confirmation and password-reset emails. The default Supabase email sender has rate limits; production email should use a verified SMTP provider. Never disable email confirmation solely to work around delivery limits without considering account security.

## 4. Storage

The existing product image bucket is named `product-image` (singular). Keep it public for product image display, with the current 5 MB upload limit. Verify upload policies allow only authorized store admins to upload, update, or delete objects. Do not create a second bucket with a different spelling unless the application code is updated too.

## 5. Administrator access

The first administrator must already have a matching active row in `public.admin_users` with role `admin` or `super_admin`. Do not expose an open public admin-registration page. The Next.js proxy checks the authenticated user and `public.is_store_admin()` before allowing access to `/admin/*` routes (except the public `/admin/login` page). Database RLS and the security-definer admin functions remain the final data/action authorization layer. Verify admin login, dashboard, every protected operation, and denial of all admin routes/actions with a non-admin customer account.

## 6. Payments and delivery

Customer checkout requires login so every new order is linked to its owner's order history. Cash on Delivery is the only enabled checkout method until merchant integrations are configured. bKash, Nagad, and Rocket are shown as unavailable rather than accepting orders with no real payment flow.

Before enabling online payments, obtain the official merchant credentials, complete the provider's onboarding, configure server-side secrets (never `NEXT_PUBLIC_*`), and implement/test provider callbacks and signature verification. Similarly, connect a delivery provider only after obtaining its API credentials and agreeing on service areas, rates, and return workflows.

## 7. Local quality checks

On Windows PowerShell:

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run dev
```

Open `http://localhost:3000` for the storefront and `http://localhost:3000/admin/login` for administration. Do not merge the audit branch into `master` until the quality workflow passes and the end-to-end checklist below is verified.

## 8. Final acceptance checklist

- [ ] Register a customer, confirm email, log in, and log out.
- [ ] Change password while logged in; test forgot/reset password with a fresh email link.
- [ ] Update profile and phone; confirm values persist after refresh.
- [ ] Add/edit/delete addresses and set a default address.
- [ ] Add/remove wishlist products; verify persistence.
- [ ] Add products to cart, refresh, change quantities, and remove items.
- [ ] Complete a Cash on Delivery order while logged in; verify it appears in customer order history and admin orders.
- [ ] Verify checkout rejects out-of-stock/inactive products and closed/maintenance store states.
- [ ] Test admin product/category CRUD and image upload.
- [ ] Test order status changes and payment status synchronization.
- [ ] Test stock increase, decrease, exact adjustment to zero, and inventory history.
- [ ] Test customer account cannot read another customer's orders, addresses, or wishlist.
- [ ] Test a non-admin cannot access admin data/actions.
- [ ] Verify mobile layout, navigation, empty states, loading states, and error messages.
- [ ] Configure production domain, SMTP, backups, monitoring, payment merchant, and delivery credentials before public launch.
