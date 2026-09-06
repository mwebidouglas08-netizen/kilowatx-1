import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — KilowattX',
  description: 'KilowattX privacy policy. Learn how we collect, use, and protect your personal data on our decentralized energy platform.',
};

export default function PrivacyPage() {
  return (
    <div className="flex flex-col items-center bg-gray-50">
      <section className="w-full py-16 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h1 className="text-4xl font-extrabold mb-2">Privacy Policy</h1>
          <p className="text-slate-300 text-sm">Last updated: September 2026</p>
        </div>
      </section>
      <div className="max-w-3xl mx-auto py-16 px-4 w-full">
        <div className="bg-white rounded-2xl p-8 sm:p-12 border border-gray-100 shadow-sm prose prose-gray max-w-none">
          <h2>1. Information We Collect</h2>
          <p>We collect information you provide directly: name, email, phone number, address, meter number, and household size when you create an account. For technicians, we collect National ID details and professional certifications for KYC verification.</p>
          <p>We automatically collect usage data from IoT smart meters, including energy consumption patterns, meter health status, and blockchain transaction records.</p>

          <h2>2. How We Use Your Information</h2>
          <ul>
            <li>To provide and maintain the KilowattX platform services</li>
            <li>To process energy tracking, carbon credit generation, and payments</li>
            <li>To verify technician identities and maintain platform safety</li>
            <li>To send transactional emails (welcome, updates, job notifications)</li>
            <li>To improve our services and develop new features</li>
          </ul>

          <h2>3. Data Sharing</h2>
          <p>We do not sell your personal data to third parties. We may share anonymized, aggregated data with research partners and carbon credit buyers. Personal information is only shared with your explicit consent or as required by law.</p>

          <h2>4. Blockchain Data</h2>
          <p>Transactions recorded on the blockchain are pseudonymous and permanent. Energy usage data, carbon credits, and NFT ownership are publicly verifiable but not linked to your personal identity.</p>

          <h2>5. Data Security</h2>
          <p>We implement industry-standard encryption, secure authentication, and regular security audits. However, no method of transmission over the Internet is 100% secure.</p>

          <h2>6. Your Rights</h2>
          <p>You have the right to access, correct, or delete your personal data. You can request data export or account deletion by contacting us at <strong>info@kilowattx.com</strong>.</p>

          <h2>7. Cookies</h2>
          <p>We use essential cookies for platform functionality and analytics cookies to improve your experience. You can manage cookie preferences through the cookie banner.</p>

          <h2>8. Changes to This Policy</h2>
          <p>We may update this policy periodically. Changes will be posted on this page with an updated revision date.</p>

          <h2>9. Contact</h2>
          <p>For privacy-related inquiries, email <strong>info@kilowattx.com</strong> or call <strong>+254 796 820 013</strong>.</p>
        </div>
        <div className="mt-8 text-center">
          <Link href="/" className="text-blue-600 hover:text-blue-800 font-medium text-sm">&larr; Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
