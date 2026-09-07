import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Providers } from "@/components/Providers";
import { WhatsAppWidget } from "@/components/WhatsAppWidget";
import { CookieBanner } from "@/components/CookieBanner";
import { ChatBotWidget } from "@/components/ChatBot";

const inter = Inter({ subsets: ["latin"] });

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient><linearGradient id="bolt" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#10b981"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="2" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="100" height="100" rx="20" fill="url(#bg)"/><path filter="url(#glow)" fill="url(#bolt)" d="M60 15L25 55H48L38 85L75 40H52L65 15Z"/></svg>`;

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
    icon: { url: `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`, type: "image/svg+xml" },
    apple: { url: `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`, type: "image/svg+xml" },
  },
  metadataBase: new URL("https://kilowattx-user-frontend-rouge.vercel.app"),
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <Navbar />
          <main>{children}</main>
          <WhatsAppWidget />
          <ChatBotWidget />
          <CookieBanner />
        </Providers>
      </body>
    </html>
  );
}
