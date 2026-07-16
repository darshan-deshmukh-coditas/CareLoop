import { Redis } from 'ioredis';
import { env } from './config.js';
import { Role, RequestStatus, Priority } from 'shared-common';
import appointmentRepo from './appointment.repo.js';
import { AppointmentResponse } from './appointment.responses.js';

// Setup Redis client for publishing
const redis = new Redis(env.REDIS_URL);
redis.on('error', (err: any) => console.error('Redis Client Error in Appointment-Service', err));

const createRequest = async (userId: string, data: { appointmentType: string; description: string; files?: any[] }) => {
  const { appointmentType, description, files } = data;

  const request = await appointmentRepo.createRequest({
    patientId: userId,
    appointmentType,
    description,
    status: RequestStatus.SUBMITTED,
  });

  if (Array.isArray(files) && files.length > 0) {
    for (const file of files) {
      await appointmentRepo.createDocument({
        appointmentRequestId: request.id,
        fileName: file.fileName,
        fileUrl: file.fileUrl,
        fileType: file.fileType
      });
    }
  }

  // Publish event for intelligent intake review
  await redis.publish('appointment.submitted', JSON.stringify({
    appointmentRequestId: request.id,
    patientId: userId
  }));

  // Broadcast live update inside platform
  await redis.publish('appointment.events', JSON.stringify({
    type: 'appointment.submitted',
    payload: { appointmentRequestId: request.id, patientId: userId }
  }));

  return request;
};

const getRequests = async (userId: string, userRole: Role) => {
  if (userRole === Role.PATIENT) {
    return appointmentRepo.findPatientRequests(userId);
  }
  return appointmentRepo.findStaffRequests();
};

const getRequestDetails = async (id: string, userId: string, userRole: Role) => {
  const request = await appointmentRepo.findRequestWithRelations(id);
  if (!request) {
    throw AppointmentResponse.NOT_FOUND;
  }

  if (userRole === Role.PATIENT && request.patientId !== userId) {
    throw AppointmentResponse.ACCESS_DENIED;
  }

  return request;
};

const scheduleAppointment = async (
  requestId: string,
  data: { scheduledTime: string; roomNumber?: string; providerName: string }
) => {
  const { scheduledTime, roomNumber, providerName } = data;

  const request = await appointmentRepo.findRequestWithAppt(requestId);
  if (!request) {
    throw AppointmentResponse.NOT_FOUND;
  }

  let appt = request.appointment;
  if (appt) {
    appt.scheduledTime = new Date(scheduledTime);
    appt.roomNumber = roomNumber || null;
    appt.providerName = providerName;
    await appt.save();
  } else {
    appt = await appointmentRepo.createAppointment({
      appointmentRequestId: request.id,
      scheduledTime: new Date(scheduledTime),
      roomNumber: roomNumber || null,
      providerName,
    });
  }

  // Auto-approve pending reschedule requests if resolving one
  const pendingReschedules = await appointmentRepo.findPendingReschedules(appt.id);
  for (const r of pendingReschedules) {
    r.status = 'approved';
    await r.save();
  }

  request.status = RequestStatus.SCHEDULED;
  await request.save();

  // Publish event
  await redis.publish('appointment.events', JSON.stringify({
    type: 'appointment.scheduled',
    payload: {
      appointmentRequestId: request.id,
      patientId: request.patientId,
      scheduledTime,
      providerName,
      roomNumber
    }
  }));

  return appt;
};

const requestInfo = async (requestId: string, userId: string, data: { message: string }) => {
  const { message } = data;

  const request = await appointmentRepo.findRequestById(requestId);
  if (!request) {
    throw AppointmentResponse.NOT_FOUND;
  }

  request.status = RequestStatus.INFO_REQUESTED;
  await request.save();

  await appointmentRepo.createMessage({
    appointmentRequestId: request.id,
    senderId: userId,
    content: message,
    type: 'info_request'
  });

  // Publish event
  await redis.publish('appointment.events', JSON.stringify({
    type: 'appointment.info_requested',
    payload: {
      appointmentRequestId: request.id,
      patientId: request.patientId,
      message
    }
  }));

  return request;
};

const declineRequest = async (requestId: string, userId: string, data: { reason: string }) => {
  const { reason } = data;

  const request = await appointmentRepo.findRequestById(requestId);
  if (!request) {
    throw AppointmentResponse.NOT_FOUND;
  }

  request.status = RequestStatus.DECLINED;
  await request.save();

  await appointmentRepo.createMessage({
    appointmentRequestId: request.id,
    senderId: userId,
    content: `Appointment request declined. Reason: ${reason}`,
    type: 'info_request'
  });

  // Publish event
  await redis.publish('appointment.events', JSON.stringify({
    type: 'appointment.declined',
    payload: {
      appointmentRequestId: request.id,
      patientId: request.patientId,
      reason
    }
  }));

  return request;
};

const requestReschedule = async (requestId: string, userId: string, data: { requestedTime: string; reason: string }) => {
  const { requestedTime, reason } = data;

  const request = await appointmentRepo.findRequestWithAppt(requestId);
  if (!request || !request.appointment) {
    throw AppointmentResponse.APPOINTMENT_NOT_FOUND;
  }

  if (request.patientId !== userId) {
    throw AppointmentResponse.ACCESS_DENIED;
  }

  const reschedule = await appointmentRepo.createRescheduleRequest({
    appointmentId: request.appointment.id,
    requestedTime: new Date(requestedTime),
    reason,
    status: 'pending'
  });

  await appointmentRepo.createMessage({
    appointmentRequestId: request.id,
    senderId: userId,
    content: `Patient requested to reschedule appointment to ${new Date(requestedTime).toLocaleString()}. Reason: ${reason}`,
    type: 'user_message'
  });

  // Publish event
  await redis.publish('appointment.events', JSON.stringify({
    type: 'reschedule.requested',
    payload: {
      appointmentRequestId: request.id,
      patientId: request.patientId,
      requestedTime,
      reason
    }
  }));

  return reschedule;
};

const resolveReschedule = async (requestId: string, userId: string, data: { approve: boolean }) => {
  const { approve } = data;

  const request = await appointmentRepo.findRequestWithApptAndReschedules(requestId);
  if (!request || !request.appointment) {
    throw AppointmentResponse.APPOINTMENT_NOT_FOUND;
  }

  const pending = request.appointment.rescheduleRequests?.find((r) => r.status === 'pending');
  if (!pending) {
    throw AppointmentResponse.PENDING_RESCHEDULE_NOT_FOUND;
  }

  if (approve) {
    request.appointment.scheduledTime = pending.requestedTime;
    await request.appointment.save();
    pending.status = 'approved';
  } else {
    pending.status = 'rejected';
  }
  await pending.save();

  await appointmentRepo.createMessage({
    appointmentRequestId: request.id,
    senderId: userId,
    content: `Reschedule request has been ${approve ? 'approved' : 'declined'} by coordinator.`,
    type: 'info_request'
  });

  // Publish event
  await redis.publish('appointment.events', JSON.stringify({
    type: 'reschedule.resolved',
    payload: {
      appointmentRequestId: request.id,
      patientId: request.patientId,
      approve
    }
  }));

  return pending;
};

const sendMessage = async (requestId: string, userId: string, userRole: Role, data: { content: string }) => {
  const { content } = data;

  const request = await appointmentRepo.findRequestById(requestId);
  if (!request) {
    throw AppointmentResponse.NOT_FOUND;
  }

  if (userRole === Role.PATIENT && request.patientId !== userId) {
    throw AppointmentResponse.ACCESS_DENIED;
  }

  const msg = await appointmentRepo.createMessage({
    appointmentRequestId: request.id,
    senderId: userId,
    content: content,
    type: 'user_message'
  });

  if (userRole === Role.PATIENT && request.status === RequestStatus.INFO_REQUESTED) {
    request.status = RequestStatus.SUBMITTED;
    await request.save();

    await redis.publish('appointment.events', JSON.stringify({
      type: 'appointment.updated',
      payload: { appointmentRequestId: request.id, patientId: request.patientId }
    }));
  }

  // Publish messaging event
  await redis.publish('appointment.events', JSON.stringify({
    type: 'message.created',
    payload: {
      appointmentRequestId: request.id,
      messageId: msg.id,
      senderRole: userRole,
      content: content
    }
  }));

  return msg;
};

export default {
  createRequest,
  getRequests,
  getRequestDetails,
  scheduleAppointment,
  requestInfo,
  declineRequest,
  requestReschedule,
  resolveReschedule,
  sendMessage
};
