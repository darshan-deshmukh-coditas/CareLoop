import { Server } from 'socket.io';
import { Logger } from 'shared-common';

const logger = new Logger('websocket');

export function registerSocketHandler(io: Server) {
  io.on('connection', (socket: any) => {
    const user = socket.data.user;
    logger.info(`User connected to websocket: ${user.name || user.email} (${user.role}) [ID: ${user.id}]`);

    socket.join(`user:${user.id}`);
    socket.join(`role:${user.role}`);

    socket.on('join_appointment', (requestId: string) => {
      socket.join(`appointment:${requestId}`);
      logger.info(`User ${user.id} joined appointment room: ${requestId}`);
    });

    socket.on('leave_appointment', (requestId: string) => {
      socket.leave(`appointment:${requestId}`);
      logger.info(`User ${user.id} left appointment room: ${requestId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`User disconnected from websocket: ${user.email}`);
    });
  });
}

export function translateRedisMessage(io: Server, channel: string, message: string) {
  try {
    const data = JSON.parse(message);
    const { type, payload } = data;

    logger.info(`WebSocket service received Redis event [${channel}] type [${type}]`);

    if (channel === 'notification.created') {
      io.to(`user:${payload.userId}`).emit('notification.received', payload);
    } 
    
    else if (channel === 'appointment.events') {
      switch (type) {
        case 'appointment.submitted':
          io.to('role:coordinator').to('role:admin').emit('appointment_submitted', payload);
          break;

        case 'appointment.updated':
        case 'appointment.intake.completed':
          io.to(`user:${payload.patientId}`).to('role:coordinator').to('role:admin').emit('appointment_updated', payload);
          break;

        case 'appointment.scheduled':
          io.to(`user:${payload.patientId}`).to('role:coordinator').to('role:admin').emit('appointment_scheduled', payload);
          break;

        case 'appointment.info_requested':
          io.to(`user:${payload.patientId}`).to('role:coordinator').to('role:admin').emit('appointment_info_requested', payload);
          break;

        case 'appointment.declined':
          io.to(`user:${payload.patientId}`).to('role:coordinator').to('role:admin').emit('appointment_declined', payload);
          break;

        case 'reschedule.requested':
          io.to(`user:${payload.patientId}`).to('role:coordinator').to('role:admin').emit('reschedule_requested', payload);
          break;

        case 'reschedule.resolved':
          io.to(`user:${payload.patientId}`).to('role:coordinator').to('role:admin').emit('reschedule_resolved', payload);
          break;

        case 'message.created':
          io.to(`appointment:${payload.appointmentRequestId}`).emit('message_received', payload);
          io.to(`user:${payload.patientId}`).to('role:coordinator').to('role:admin').emit('message_alert', payload);
          break;

        default:
          logger.warn(`Unhandled socket event type: ${type}`);
      }
    }
  } catch (err) {
    logger.error('Error handling Redis message in WebSocket-Service', err);
  }
}
