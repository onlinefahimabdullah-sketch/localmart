"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";

export function StoreAvailability({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(false);

  useEffect(() => {
    // Admin panel always remains accessible
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      setMaintenanceMode(false);
      setChecking(false);
      return;
    }

    let cancelled = false;

    async function checkStoreStatus() {
      setChecking(true);

      const { data, error } = await supabase
        .from("store_settings")
        .select("setting_value")
        .eq("setting_key", "maintenance_mode")
        .maybeSingle();

      if (cancelled) return;

      if (error || !data) {
        // Fail closed: do not expose the storefront when its availability cannot be verified.
        setAvailabilityError(true);
        setMaintenanceMode(false);
      } else {
        setAvailabilityError(false);
        setMaintenanceMode(data.setting_value?.toLowerCase() === "true");
      }

      setChecking(false);
    }

    checkStoreStatus();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (checking) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-black" />
          <p className="text-sm text-gray-500">
            Loading store...
          </p>
        </div>
      </main>
    );
  }

  if (availabilityError) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-950 px-6 text-white">
        <div className="max-w-lg text-center">
          <h1 className="mb-4 text-3xl font-bold">Store Temporarily Unavailable</h1>
          <p className="text-gray-400">
            We cannot verify the store status right now. Please try again shortly.
          </p>
        </div>
      </main>
    );
  }

  if (maintenanceMode) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-950 px-6 text-white">
        <div className="max-w-lg text-center">
          <div className="mb-6 text-6xl">🛠️</div>

          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-400">
            Under Maintenance
          </p>

          <h1 className="mb-5 text-3xl font-bold sm:text-5xl">
            We Will Be Back Soon
          </h1>

          <p className="text-base leading-7 text-gray-400">
            Our store is currently undergoing scheduled
            maintenance. We are working to improve your
            shopping experience. Please visit us again soon.
          </p>

          <div className="mt-8 text-sm text-gray-500">
            Thank you for your patience.
          </div>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}