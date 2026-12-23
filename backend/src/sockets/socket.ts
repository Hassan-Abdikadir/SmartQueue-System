import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { env } from '../config/env';

let io: SocketIOServer | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.FRONTEND_URL.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  io.on('connection', (socket: Socket) => {
    socket.on('join:branch', (payload: { branchId?: string }) => {
      if (payload?.branchId) {
        socket.join(`branch:${payload.branchId}`);
      }
    });

    socket.on('leave:branch', (payload: { branchId?: string }) => {
      if (payload?.branchId) {
        socket.leave(`branch:${payload.branchId}`);
      }
    });

    socket.on('join:ticket', (payload: { ticketId?: string }) => {
      if (payload?.ticketId) {
        socket.join(`ticket:${payload.ticketId}`);
      }
    });

    socket.on('join:user', (payload: { userId?: string }) => {
      if (payload?.userId) {
        socket.join(`user:${payload.userId}`);
      }
    });
  });

  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export function emitBranchQueueUpdate(branchId: string, payload: unknown): void {
  io?.to(`branch:${branchId}`).emit('queue:updated', payload);
}

export function emitTicketCalled(
  branchId: string,
  ticketId: string,
  payload: {
    ticketId: string;
    ticketNumber: string;
    counterName: string;
    serviceName: string;
    customerName?: string | null;
    audioText: string;
  }
): void {
  io?.to(`branch:${branchId}`).emit('ticket:called', payload);
  io?.to(`ticket:${ticketId}`).emit('ticket:called', payload);
}

export function emitTicketRecalled(
  branchId: string,
  ticketId: string,
  payload: {
    ticketId: string;
    ticketNumber: string;
    counterName: string;
    serviceName: string;
    audioText: string;
  }
): void {
  io?.to(`branch:${branchId}`).emit('ticket:recalled', payload);
  io?.to(`ticket:${ticketId}`).emit('ticket:recalled', payload);
}

export function emitTicketStatusChanged(ticketId: string, payload: unknown): void {
  io?.to(`ticket:${ticketId}`).emit('ticket:status_changed', payload);
}

export function emitUserNotification(userId: string, payload: unknown): void {
  io?.to(`user:${userId}`).emit('notification:new', payload);
}
