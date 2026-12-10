"use client";

import { usePathname } from "next/navigation";
import AdminSidebar from "@/components/admin-sidebar";

export default function AdminLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login") return <>{children}</>;

  return (
    <div className="min-h-screen bg-[#f7f9f6] text-slate-900 md:flex">
      <AdminSidebar />
      <div className="min-w-0 flex-1">
        <div className="min-h-screen">{children}</div>
      </div>
    </div>
  );
}
