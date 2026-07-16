import 'dotenv/config';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { Redis } from 'ioredis';
import jwt from 'jsonwebtoken';
import { Logger } from 'shared-common';
import { registerSocketHandler, translateRedisMessage } from './websocket.service.js';

const PORT = process.env.WEBSOCKET_SERVICE_PORT || 5004;
const CLIENT_JWT_SECRET = process.env.CLIENT_JWT_SECRET || 'careloop_client_jwt_secret_key_12345';
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const logger = new Logger('websocket');

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const redisSub = new Redis(REDIS_URL);
redisSub.on('error', (err: any) => logger.error('Redis Subscriber Error in WebSocket-Service', err));

interface UserPayload {
  id: string;
  role: string;
  email: string;
  name?: string;
}

// Authentication middleware
io.use((socket: any, next: any) => {
  const cookieHeader = socket.handshake.headers.cookie || '';
  const match = cookieHeader.match(/authCookie=([^;]+)/);
  let token = match ? match[1] : null;

  if (!token && socket.handshake.auth && socket.handshake.auth.token) {
    token = socket.handshake.auth.token;
  }

  if (!token) {
    logger.info('Socket connection rejected: No authentication token.');
    return next(new Error('Unauthorized'));
  }

  try {
    const decoded = jwt.verify(token, CLIENT_JWT_SECRET) as UserPayload;
    socket.data.user = decoded;
    next();
  } catch (err) {
    logger.info('Socket connection rejected: Invalid token.');
    return next(new Error('Unauthorized'));
  }
});

registerSocketHandler(io);

async function startRedisSubscription() {
  await redisSub.subscribe('appointment.events', 'notification.created');
  logger.info('WebSocket service listening on Redis channels "appointment.events", "notification.created"...');

  redisSub.on('message', (channel: string, message: string) => {
    translateRedisMessage(io, channel, message);
  });
}

startRedisSubscription();

httpServer.listen(PORT, () => {
  logger.info(`WebSocket service running on port ${PORT}`);
});
