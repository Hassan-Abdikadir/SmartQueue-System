export type UserRole =
  | 'SUPER_ADMIN'
  | 'ORG_ADMIN'
  | 'STAFF'
  | 'RECEPTIONIST'
  | 'CUSTOMER';

export type TicketStatus =
  | 'WAITING'
  | 'CALLED'
  | 'SERVING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'SKIPPED'
  | 'NO_SHOW'
  | 'TRANSFERRED';

export type TicketPriority = 'NORMAL' | 'APPOINTMENT' | 'ELDERLY' | 'VIP' | 'URGENT';

export type CounterStatus = 'ONLINE' | 'PAUSED' | 'OFFLINE';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  organizationId: string | null;
  organization?: {
    id: string;
    name: string;
    slug: string;
    primaryColor?: string;
  } | null;
  employee?: {
    id: string;
    branchId: string;
    departmentId?: string | null;
    branch?: { id: string; name: string; code: string };
    department?: { id: string; name: string } | null;
  } | null;
  customerId?: string | null;
  isDemoMode?: boolean;
}

export interface OrganizationItem {
  id: string;
  name: string;
  slug: string;
  industry: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  primaryColor: string;
  isActive: boolean;
  subscription?: { id: string; name: string; tier: string };
  branches?: Array<{ id: string; name: string; code: string; address?: string | null }>;
  _count?: { branches: number; users: number };
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tier: 'FREE' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
  monthlyPrice: number | string;
  yearlyPrice: number | string;
  maxBranches: number;
  maxStaff: number;
  maxServices: number;
  features: string[];
}
