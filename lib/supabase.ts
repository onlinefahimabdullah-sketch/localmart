"use client";

import { createBrowserClient } from "@supabase/ssr";

// Use the same cookie-backed browser session as the Next.js proxy and
// server-side Supabase client so login state is shared across the storefront.
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
