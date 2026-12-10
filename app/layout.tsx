import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/lib/cart-context";
import { StoreAvailability } from "@/components/store-availability";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LocalMart | Online Shopping",
  description: "Shop your everyday essentials at LocalMart.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={
        geistSans.variable +
        " " +
        geistMono.variable +
        " h-full antialiased"
      }
    >
      <body className="min-h-full flex flex-col">
        <CartProvider>
          <Suspense
            fallback={
              <main className="flex min-h-screen items-center justify-center bg-white">
                <p className="text-sm text-slate-500">Loading store...</p>
              </main>
            }
          >
            <StoreAvailability>{children}</StoreAvailability>
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}