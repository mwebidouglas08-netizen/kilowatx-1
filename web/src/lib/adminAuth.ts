// web/src/lib/adminAuth.ts

// Demo credentials (Change these in production or connect to your backend auth)
export const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'kilowattx2024',
};

export const login = (username: string, password: string): boolean => {
  if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('kilowattx_admin_session', 'authenticated');
    }
    return true;
  }
  return false;
};

export const logout = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('kilowattx_admin_session');
  }
};

export const isAuthenticated = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('kilowattx_admin_session') === 'authenticated';
};
