import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RootLayoutClient } from "./layout.client";

export const metadata: Metadata = {
  title: "Flight Booking - Book Flights Online",
  description:
    "Search, book, and manage your flight reservations with ease. Fast, secure, and reliable flight booking platform.",
  keywords: "flights, booking, travel, airlines, reservations",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icon-192x192.png",
  },
  appleWebApp: { 
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Flight Booking",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#0066ff" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Flight Booking" />
      </head>
      <body className="bg-gray-50">
        <RootLayoutClient>{children}</RootLayoutClient>
      </body>
    </html>
  );
}
