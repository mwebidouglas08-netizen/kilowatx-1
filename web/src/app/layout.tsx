import type { Metadata, Viewport } from "next";
import React from "react";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Providers } from "@/components/Providers";
import { WhatsAppWidget } from "@/components/WhatsAppWidget";
import { CookieBanner } from "@/components/CookieBanner";
import { ChatBotWidget } from "@/components/ChatBot";
import { InstallBanner } from "@/components/InstallBanner";
import { SWRegister } from "@/components/SWRegister";
import { PageLoader } from "@/components/ui/PageLoader";
import { PushNotifications } from "@/components/PushNotifications";
import { GlobalCallAndPushListener } from "@/components/GlobalCallAndPushListener";

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient><linearGradient id="bolt" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#10b981"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="2" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="100" height="100" rx="20" fill="url(#bg)"/><path filter="url(#glow)" fill="url(#bolt)" d="M60 15L25 55H48L38 85L75 40H52L65 15Z"/></svg>`;

export const viewport: Viewport = {
  themeColor: "#6b8253",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export const metadata: Metadata = {
  title: {
    default: "KilowattX — Decentralizing Energy Access Across Africa",
    template: "%s | KilowattX",
  },
  description: "Blockchain-powered energy platform combining IoT smart metering, solar collaboration, carbon credits, and P2P energy trading to democratize clean energy across Africa.",
  keywords: ["energy", "solar", "blockchain", "IoT", "carbon credits", "Africa", "Kenya", "decentralized energy", "P2P trading", "smart meter"],
  authors: [{ name: "KilowattX" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://kilowattx-user-frontend-rouge.vercel.app",
    siteName: "KilowattX",
    title: "KilowattX — Decentralizing Energy Access Across Africa",
    description: "Blockchain-powered energy platform combining IoT smart metering, solar collaboration, carbon credits, and P2P energy trading.",
    images: [
      {
        url: "https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800",
        width: 1200,
        height: 630,
        alt: "KilowattX - Decentralizing Energy Access Across Africa",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "KilowattX — Decentralizing Energy Access Across Africa",
    description: "Blockchain-powered energy platform combining IoT, DeFi, and community solar collaboration.",
    images: ["https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800"],
  },
  icons: {
    icon: { url: `/icons/icon-192x192.svg`, type: "image/svg+xml" },
    apple: { url: `/icons/icon-192x192.svg`, type: "image/svg+xml" },
  },
  manifest: "/manifest.json",
  metadataBase: new URL("https://kilowattx-user-frontend-rouge.vercel.app"),
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cabin:wght@400;700&family=Lato:ital,wght@0,300;0,400;0,700;0,900;1,300;1,400;1,700;1,900&display=swap"
          rel="stylesheet"
        />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.svg" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="KilowattX" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className="font-sans bg-cloud-white text-graphite antialiased" style={{ scrollBehavior: 'smooth' }}>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[9999] focus:bg-blue-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-medium">
          Skip to content
        </a>
        <Providers>
          <SWRegister />
          <React.Suspense fallback={null}>
            <PageLoader />
          </React.Suspense>
          <Navbar />
          <main id="main-content">{children}</main>
          <InstallBanner />
          <PushNotifications />
          <GlobalCallAndPushListener />
          <WhatsAppWidget />
          <ChatBotWidget />
          <CookieBanner />
        </Providers>
      </body>
    </html>
  );
}
