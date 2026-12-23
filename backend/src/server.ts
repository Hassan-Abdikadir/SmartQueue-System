import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { initSocketServer } from './sockets/socket';
import { prisma } from './config/prisma';

const app = createApp();
const httpServer = http.createServer(app);

initSocketServer(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`🚀 SmartQueue API & Socket.IO listening on http://localhost:${env.PORT}`);
  console.log(`📡 Environment: ${env.NODE_ENV}`);
});

async function shutdown(signal: string) {
  console.log(`\n${signal} received. Closing SmartQueue server...`);
  httpServer.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
