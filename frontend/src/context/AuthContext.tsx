import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { AuthUser, UserRole } from '../types';

export const DEMO_ACCOUNTS: Record<
  UserRole,
  { email: string; password: string; label: string; route: string; user: AuthUser }
> = {
  SUPER_ADMIN: {
    email: 'superadmin@smartqueue.io',
    password: 'Password123!',
    label: 'Super Admin',
    route: '/super-admin',
    user: {
      id: 'demo-super-admin',
      fullName: 'Hassan Abdikadir',
      email: 'superadmin@smartqueue.io',
      phone: '+252 61 500 0000',
      role: 'SUPER_ADMIN',
      organizationId: null,
      isDemoMode: true,
    },
  },
  ORG_ADMIN: {
    email: 'admin@banadirhospital.so',
    password: 'Password123!',
    label: 'Org Admin',
    route: '/admin',
    user: {
      id: 'demo-org-admin',
      fullName: 'Dr. Amina Warsame',
      email: 'admin@banadirhospital.so',
      phone: '+252 61 500 1010',
      role: 'ORG_ADMIN',
      organizationId: 'demo-org-hospital',
      organization: {
        id: 'demo-org-hospital',
        name: 'Banadir Specialist Hospital',
        slug: 'banadir-specialist-hospital',
        primaryColor: '#5900E8',
      },
      isDemoMode: true,
    },
  },
  STAFF: {
    email: 'staff@banadirhospital.so',
    password: 'Password123!',
    label: 'Staff Agent',
    route: '/staff',
    user: {
      id: 'demo-staff',
      fullName: 'Dr. Mohamed Farah',
      email: 'staff@banadirhospital.so',
      phone: '+252 61 500 1020',
      role: 'STAFF',
      organizationId: 'demo-org-hospital',
      organization: {
        id: 'demo-org-hospital',
        name: 'Banadir Specialist Hospital',
        slug: 'banadir-specialist-hospital',
        primaryColor: '#5900E8',
      },
      employee: {
        id: 'demo-emp-staff',
        branchId: 'demo-branch-hq',
        departmentId: 'demo-dept-outpatient',
        branch: { id: 'demo-branch-hq', name: 'Main Hospital Branch (KM4)', code: 'BSH-HQ' },
        department: { id: 'demo-dept-outpatient', name: 'Outpatient Clinic' },
      },
      isDemoMode: true,
    },
  },
  RECEPTIONIST: {
    email: 'reception@banadirhospital.so',
    password: 'Password123!',
    label: 'Receptionist',
    route: '/reception',
    user: {
      id: 'demo-reception',
      fullName: 'Fartun Ali',
      email: 'reception@banadirhospital.so',
      phone: '+252 61 500 1030',
      role: 'RECEPTIONIST',
      organizationId: 'demo-org-hospital',
      organization: {
        id: 'demo-org-hospital',
        name: 'Banadir Specialist Hospital',
        slug: 'banadir-specialist-hospital',
        primaryColor: '#5900E8',
      },
      employee: {
        id: 'demo-emp-reception',
        branchId: 'demo-branch-hq',
        branch: { id: 'demo-branch-hq', name: 'Main Hospital Branch (KM4)', code: 'BSH-HQ' },
      },
      isDemoMode: true,
    },
  },
  CUSTOMER: {
    email: 'customer@smartqueue.io',
    password: 'Password123!',
    label: 'Customer',
    route: '/portal',
    user: {
      id: 'demo-customer',
      fullName: 'Abdirahman Nur',
      email: 'customer@smartqueue.io',
      phone: '+252 61 555 8899',
      role: 'CUSTOMER',
      organizationId: null,
      customerId: 'demo-customer-profile',
      isDemoMode: true,
    },
  },
};

export function getDefaultRouteForRole(role: UserRole): string {
  return DEMO_ACCOUNTS[role]?.route ?? '/portal';
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<AuthUser>;
  loginDemoRole: (role: UserRole) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const USER_STORAGE_KEY = 'smartqueue_user';
const ACCESS_TOKEN_KEY = 'smartqueue_access_token';
const REFRESH_TOKEN_KEY = 'smartqueue_refresh_token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem(USER_STORAGE_KEY);
    if (!saved) return null;
    try {
      return JSON.parse(saved) as AuthUser;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        if (res.data?.data) {
          setUser(res.data.data);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.data.data));
        }
      })
      .catch(() => {
        // Keep demo user if stored in demo mode; otherwise clear invalid token
        const saved = localStorage.getItem(USER_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as AuthUser;
          if (!parsed.isDemoMode) {
            localStorage.removeItem(ACCESS_TOKEN_KEY);
            localStorage.removeItem(REFRESH_TOKEN_KEY);
            localStorage.removeItem(USER_STORAGE_KEY);
            setUser(null);
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const persistSession = (authUser: AuthUser, accessToken?: string, refreshToken?: string) => {
    setUser(authUser);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authUser));
    if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  };

  const login = async (email: string, password: string): Promise<AuthUser> => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user: loggedInUser, accessToken, refreshToken } = res.data.data;
      persistSession(loggedInUser, accessToken, refreshToken);
      return loggedInUser;
    } catch (err: any) {
      // If API is unreachable and credentials match a demo account, allow seamless preview
      const demoMatch = Object.values(DEMO_ACCOUNTS).find(
        (d) => d.email.toLowerCase() === email.toLowerCase().trim() && d.password === password
      );
      if (!err?.response && demoMatch) {
        persistSession(demoMatch.user);
        return demoMatch.user;
      }
      throw new Error(
        err?.response?.data?.error?.message || 'Unable to sign in. Check your credentials.'
      );
    }
  };

  const register = async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<AuthUser> => {
    try {
      const res = await api.post('/auth/register', payload);
      const { user: createdUser, accessToken, refreshToken } = res.data.data;
      persistSession(createdUser, accessToken, refreshToken);
      return createdUser;
    } catch (err: any) {
      if (!err?.response) {
        const demoCustomer: AuthUser = {
          id: `demo-${Date.now()}`,
          fullName: payload.fullName,
          email: payload.email,
          phone: payload.phone,
          role: 'CUSTOMER',
          organizationId: null,
          customerId: `demo-cust-${Date.now()}`,
          isDemoMode: true,
        };
        persistSession(demoCustomer);
        return demoCustomer;
      }
      throw new Error(
        err?.response?.data?.error?.message || 'Registration failed. Please try again.'
      );
    }
  };

  const loginDemoRole = async (role: UserRole): Promise<AuthUser> => {
    const demo = DEMO_ACCOUNTS[role];
    try {
      const res = await api.post('/auth/login', {
        email: demo.email,
        password: demo.password,
      });
      const { user: loggedInUser, accessToken, refreshToken } = res.data.data;
      persistSession(loggedInUser, accessToken, refreshToken);
      return loggedInUser;
    } catch {
      persistSession(demo.user);
      return demo.user;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginDemoRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
