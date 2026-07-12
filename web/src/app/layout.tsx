import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Providers } from "@/components/Providers";

const inter = Inter({ subsets: ["latin"] });

// A beautiful, custom SVG favicon: A glowing blue-to-green lightning bolt on a dark slate rounded background
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient><linearGradient id="bolt" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#10b981"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="2" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="100" height="100" rx="20" fill="url(#bg)"/><path filter="url(#glow)" fill="url(#bolt)" d="M60 15L25 55H48L38 85L75 40H52L65 15Z"/></svg>`;

export const metadata: Metadata = {
  title: "KilowattX - Decentralizing Energy",
  description: "Blockchain-powered energy platform combining IoT, DeFi, and P2P infrastructure.",
  icons: {
    icon: {
      url: `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`,
      type: "image/svg+xml",
    },
    apple: {
      // Ensures the favicon also looks perfect on iOS devices when saved to the home screen
      url: `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`,
      type: "image/svg+xml",
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <Navbar />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
