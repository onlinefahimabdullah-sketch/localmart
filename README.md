# LocalMart

LocalMart is a **single-vendor e-commerce store** built with Next.js 16, React, Tailwind CSS, and Supabase.

## Core features

- Storefront, product catalogue, categories, product detail, search, and cart
- Customer registration, email confirmation, login, profile, password management, and address book
- Wishlist and customer order history
- Authenticated checkout with Cash on Delivery
- Admin dashboard, product/category management, orders, customers, payments, inventory, and store settings
- Supabase Row Level Security and restricted database functions

LocalMart is not a multi-vendor marketplace. Products, pricing, inventory, and store operations are managed centrally.

## Local development

1. Install Node.js (use the version supported by the deployment environment).
2. Install dependencies:

   ```powershell
   npm.cmd ci
   ```

3. Create `.env.local` in the project root:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
   ```

4. Start the development server:

   ```powershell
   npm.cmd run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Quality checks

Run these before deployment:

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

GitHub Actions runs the same checks on pushes and pull requests.

## Database and production configuration

Read [Production Setup and Launch Checklist](docs/PRODUCTION_SETUP.md) before applying migrations or deploying. It documents the required Supabase migrations, Auth redirect URLs, Storage bucket, admin access, payment limitations, and end-to-end acceptance checks.

**Do not commit `.env.local`, Supabase service-role keys, payment credentials, or other secrets.** Keep merchant secrets server-side only.

## Current payment status

Cash on Delivery is enabled. bKash, Nagad, and Rocket remain unavailable in checkout until official merchant credentials, provider callbacks, and verification are implemented and tested.
