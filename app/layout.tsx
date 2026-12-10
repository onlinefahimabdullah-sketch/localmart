import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/lib/cart-context";
import { StoreAvailability } from "@/components/store-availability";
import { StoreChrome } from "@/components/store-chrome";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  variable: "--font-bengali",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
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
        " " +
        notoSansBengali.variable +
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
            <StoreAvailability>
              <StoreChrome />
              {children}
            </StoreAvailability>
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
