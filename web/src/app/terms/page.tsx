import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms & Conditions — KilowattX',
  description: 'KilowattX terms and conditions. Read the rules governing use of our decentralized energy platform, services, and blockchain features.',
};

export default function TermsPage() {
  return (
    <div className="flex flex-col items-center bg-gray-50">
      <section className="w-full py-16 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h1 className="text-4xl font-extrabold mb-2">Terms & Conditions</h1>
          <p className="text-slate-300 text-sm">Last updated: September 2026</p>
        </div>
      </section>
      <div className="max-w-3xl mx-auto py-16 px-4 w-full">
        <div className="bg-white rounded-2xl p-8 sm:p-12 border border-gray-100 shadow-sm prose prose-gray max-w-none">
          <h2>1. Acceptance of Terms</h2>
          <p>By accessing or using KilowattX, you agree to be bound by these Terms & Conditions. If you do not agree, do not use the platform.</p>

          <h2>2. Platform Description</h2>
          <p>KilowattX is a decentralized energy platform providing IoT smart metering, blockchain-verified energy tracking, carbon credit generation, peer-to-peer energy trading, and maintenance services through a network of verified technicians.</p>

          <h2>3. Account Responsibilities</h2>
          <p>You are responsible for maintaining the confidentiality of your account credentials. You must provide accurate and complete information during registration. You are liable for all activities under your account.</p>

          <h2>4. Technician Obligations</h2>
          <p>Technicians must complete KYC verification before accessing job features. Technicians agree to provide quality services, maintain accurate records, and comply with platform standards. Misrepresentation of credentials results in permanent ban.</p>

          <h2>5. Payments & Escrow</h2>
          <p>All service payments are held in escrow and released only after job completion and customer approval. A 15% platform fee applies to all completed jobs. M-Pesa and stablecoin payments are supported.</p>

          <h2>6. Carbon Credits & NFTs</h2>
          <p>Carbon credits are generated from verified energy data and tradeable on supported exchanges. Solar NFTs represent fractional ownership and are subject to blockchain transaction risks. KilowattX does not guarantee returns.</p>

          <h2>7. Prohibited Conduct</h2>
          <ul>
            <li>Manipulating energy data or meter readings</li>
            <li>Creating multiple accounts for fraudulent purposes</li>
            <li>Unauthorized access to platform systems</li>
            <li>Violating applicable laws or regulations</li>
          </ul>

          <h2>8. Limitation of Liability</h2>
          <p>KilowattX provides the platform &quot;as is&quot; without warranties. We are not liable for indirect, incidental, or consequential damages arising from platform use.</p>

          <h2>9. Dispute Resolution</h2>
          <p>Disputes are governed by the laws of Kenya. Any disputes not resolved through the platform&apos;s internal process shall be submitted to arbitration in Nairobi.</p>

          <h2>10. Changes</h2>
          <p>We reserve the right to modify these terms. Continued use after changes constitutes acceptance. Material changes will be communicated via email.</p>

          <h2>11. Contact</h2>
          <p>For questions about these terms, email <strong>info@kilowattx.com</strong> or call <strong>+254 796 820 013</strong>.</p>
        </div>
        <div className="mt-8 text-center">
          <Link href="/" className="text-blue-600 hover:text-blue-800 font-medium text-sm">&larr; Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
