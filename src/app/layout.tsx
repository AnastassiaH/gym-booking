import type { Metadata } from "next";
import { Manrope, Unbounded } from "next/font/google";
import { Suspense } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader, SiteHeaderFallback } from "@/components/SiteHeader";
import "./globals.css";

// Шрифти з кирилицею: Manrope — основний текст, Unbounded — широкі "спортивні" заголовки
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: 'Gym Booking',
  description: 'Booking app for personal trainers',
  openGraph: {
    title: 'Gym Booking',
    description: 'Booking app for personal trainers: calendar, client self-booking, packages and admin panel.',
    url: 'https://gym-booking-eight.vercel.app',
    siteName: 'Gym Booking',
    images: [{ url: '/og.png', width: 1200, height: 630 }],
    type: 'website',
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="uk"
      className={`${manrope.variable} ${unbounded.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Шапка читає сесію (cookies), тому вона в Suspense */}
        <Suspense fallback={<SiteHeaderFallback />}>
          <SiteHeader />
        </Suspense>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
