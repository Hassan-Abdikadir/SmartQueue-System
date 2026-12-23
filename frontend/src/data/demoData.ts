import type { TicketPriority, TicketStatus } from '../types';

export interface DemoService {
  id: string;
  departmentId: string;
  departmentName: string;
  branchId: string;
  branchName: string;
  organizationId: string;
  organizationName: string;
  name: string;
  description: string;
  prefix: string;
  avgServiceMinutes: number;
  waitingCount: number;
  activeCounters: number;
}

export interface DemoTicket {
  id: string;
  ticketNumber: string;
  serviceId: string;
  serviceName: string;
  branchId: string;
  branchName: string;
  organizationName: string;
  customerName: string;
  customerPhone?: string;
  status: TicketStatus;
  priority: TicketPriority;
  counterName?: string | null;
  position?: number;
  peopleAhead?: number;
  estimatedWaitMinutes?: number;
  createdAt: string;
  completedAt?: string | null;
  feedback?: { rating: number; comment?: string | null } | null;
}

export interface DemoAppointment {
  id: string;
  bookingCode: string;
  branchId: string;
  branchName: string;
  organizationName: string;
  serviceId: string;
  serviceName: string;
  customerName: string;
  customerPhone?: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  status: 'SCHEDULED' | 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  notes?: string;
  ticketNumber?: string | null;
}

export interface DemoNotification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const DEMO_SERVICES: DemoService[] = [
  {
    id: 'srv-gen-consult',
    departmentId: 'dept-outpatient',
    departmentName: 'Outpatient Clinic',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationId: 'demo-org-hospital',
    organizationName: 'Banadir Specialist Hospital',
    name: 'General Consultation',
    description: 'Doctor consultation, vitals checkup, and medical advice',
    prefix: 'A',
    avgServiceMinutes: 12,
    waitingCount: 4,
    activeCounters: 3,
  },
  {
    id: 'srv-lab-diag',
    departmentId: 'dept-diagnostics',
    departmentName: 'Diagnostics & Pharmacy',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationId: 'demo-org-hospital',
    organizationName: 'Banadir Specialist Hospital',
    name: 'Lab & Diagnostics',
    description: 'Blood analysis, rapid screening, and diagnostic imaging',
    prefix: 'B',
    avgServiceMinutes: 15,
    waitingCount: 3,
    activeCounters: 2,
  },
  {
    id: 'srv-pharmacy',
    departmentId: 'dept-diagnostics',
    departmentName: 'Diagnostics & Pharmacy',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationId: 'demo-org-hospital',
    organizationName: 'Banadir Specialist Hospital',
    name: 'Pharmacy Pickup',
    description: 'Fast prescription fulfillment and pharmacist guidance',
    prefix: 'C',
    avgServiceMinutes: 5,
    waitingCount: 2,
    activeCounters: 2,
  },
  {
    id: 'srv-bank-teller',
    departmentId: 'dept-retail-bank',
    departmentName: 'Retail Banking',
    branchId: 'demo-branch-bank',
    branchName: 'Headquarters Branch',
    organizationId: 'demo-org-bank',
    organizationName: 'Premier Somali Bank',
    name: 'Teller & Cash Services',
    description: 'Deposits, withdrawals, transfers, and cheque clearance',
    prefix: 'T',
    avgServiceMinutes: 6,
    waitingCount: 5,
    activeCounters: 4,
  },
];

export const INITIAL_CUSTOMER_TICKETS: DemoTicket[] = [
  {
    id: 'tkt-active-025',
    ticketNumber: 'A-025',
    serviceId: 'srv-gen-consult',
    serviceName: 'General Consultation',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    customerName: 'Abdirahman Nur',
    customerPhone: '+252 61 555 8899',
    status: 'WAITING',
    priority: 'NORMAL',
    counterName: null,
    position: 3,
    peopleAhead: 2,
    estimatedWaitMinutes: 12,
    createdAt: new Date(Date.now() - 8 * 60000).toISOString(),
  },
  {
    id: 'tkt-past-019',
    ticketNumber: 'C-019',
    serviceId: 'srv-pharmacy',
    serviceName: 'Pharmacy Pickup',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    customerName: 'Abdirahman Nur',
    status: 'COMPLETED',
    priority: 'NORMAL',
    counterName: 'Counter 02',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    completedAt: new Date(Date.now() - 86400000 * 2 + 11 * 60000).toISOString(),
    feedback: null,
  },
  {
    id: 'tkt-past-012',
    ticketNumber: 'T-012',
    serviceId: 'srv-bank-teller',
    serviceName: 'Teller & Cash Services',
    branchId: 'demo-branch-bank',
    branchName: 'Headquarters Branch',
    organizationName: 'Premier Somali Bank',
    customerName: 'Abdirahman Nur',
    status: 'COMPLETED',
    priority: 'APPOINTMENT',
    counterName: 'Counter 01',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    completedAt: new Date(Date.now() - 86400000 * 5 + 7 * 60000).toISOString(),
    feedback: { rating: 5, comment: 'Super fast and smooth digital check-in!' },
  },
];

export const INITIAL_APPOINTMENTS: DemoAppointment[] = [
  {
    id: 'apt-202601',
    bookingCode: 'APT-202601',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    serviceId: 'srv-gen-consult',
    serviceName: 'General Consultation',
    customerName: 'Abdirahman Nur',
    customerPhone: '+252 61 555 8899',
    appointmentDate: new Date().toISOString().slice(0, 10),
    startTime: '14:00',
    endTime: '14:30',
    status: 'CONFIRMED',
    notes: 'Follow-up general consultation',
  },
];

export const INITIAL_NOTIFICATIONS: DemoNotification[] = [
  {
    id: 'notif-1',
    title: 'Ticket A-025 Issued',
    message: 'You are #3 in queue for General Consultation at Banadir Specialist Hospital.',
    isRead: false,
    createdAt: new Date(Date.now() - 8 * 60000).toISOString(),
  },
  {
    id: 'notif-2',
    title: 'Appointment Confirmed (APT-202601)',
    message: 'General Consultation today at 14:00 — Main Hospital Branch (KM4).',
    isRead: false,
    createdAt: new Date(Date.now() - 90 * 60000).toISOString(),
  },
  {
    id: 'notif-3',
    title: 'How was your recent visit?',
    message: 'Rate your Pharmacy Pickup experience (Ticket C-019) in 5 seconds.',
    isRead: true,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];
