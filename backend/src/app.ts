import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

// Domain module routers
import authRoutes from './modules/auth/auth.routes';
import subscriptionsRoutes from './modules/subscriptions/subscriptions.routes';
import organizationsRoutes from './modules/organizations/organizations.routes';
import branchesRoutes from './modules/branches/branches.routes';
import departmentsRoutes from './modules/departments/departments.routes';
import servicesRoutes from './modules/services/services.routes';
import queuesRoutes from './modules/queues/queues.routes';
import ticketsRoutes from './modules/tickets/tickets.routes';
import appointmentsRoutes from './modules/appointments/appointments.routes';
import staffRoutes from './modules/staff/staff.routes';
import customersRoutes from './modules/customers/customers.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import displayRoutes from './modules/display/display.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import feedbackRoutes from './modules/feedback/feedback.routes';
import auditLogsRoutes from './modules/audit-logs/audit-logs.routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.FRONTEND_URL.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  app.use(
    '/api/',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 500,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/health', (_req, res) => {
    res.json({
      success: true,
      service: 'SmartQueue Backend API',
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  });

  // Mount all 16 Modular Monolith API modules
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/subscriptions', subscriptionsRoutes);
  app.use('/api/v1/organizations', organizationsRoutes);
  app.use('/api/v1/branches', branchesRoutes);
  app.use('/api/v1/departments', departmentsRoutes);
  app.use('/api/v1/services', servicesRoutes);
  app.use('/api/v1/queues', queuesRoutes);
  app.use('/api/v1/tickets', ticketsRoutes);
  app.use('/api/v1/appointments', appointmentsRoutes);
  app.use('/api/v1/staff', staffRoutes);
  app.use('/api/v1/customers', customersRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/display', displayRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/feedback', feedbackRoutes);
  app.use('/api/v1/audit-logs', auditLogsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
