import 'dotenv/config';
import { Redis } from 'ioredis';
import { initDatabase } from 'shared-db';
import { Logger } from 'shared-common';
import { handleNotificationEvent } from './notification.service.js';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const logger = new Logger('notification');

const redisSub = new Redis(REDIS_URL);
redisSub.on('error', (err: any) => logger.error('Redis Subscriber Error in Notification-Service', err));

async function run() {
  await initDatabase(); // Connect to DB
  await redisSub.subscribe('notification.events', 'appointment.events');
  logger.info('Notification service subscribed to event channels...');

  redisSub.on('message', async (channel, message) => {
    await handleNotificationEvent(channel, message);
  });
}

run().catch(err => {
  logger.error('Notification service failed to start:', err);
  process.exit(1);
});
