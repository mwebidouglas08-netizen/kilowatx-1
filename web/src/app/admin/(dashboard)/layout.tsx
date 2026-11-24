import { redirect } from 'next/navigation';
import { hasValidAdminSession } from '@/lib/server/adminSession';

/**
 * Server-side authorization boundary for the admin dashboard.
 * /admin/login sits outside this route group, so no redirect loop.
 * The client-side isAuthenticated() flag is only a UI hint.
 */
export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  if (!hasValidAdminSession()) {
    redirect('/admin/login');
  }
  return <>{children}</>;
}
