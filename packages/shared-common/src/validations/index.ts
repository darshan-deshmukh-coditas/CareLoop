import { z } from 'zod';
import { Role } from '../types/index.js';

export const ZLogin = z.object({
  email: z.string().email('Please enter a valid email address.')
});

export const ZVerifyOtp = z.object({
  email: z.string().email('Please enter a valid email address.'),
  otp: z.string().length(6, 'OTP must be exactly 6 characters.')
});

export const ZUserRegister = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long.'),
  email: z.string().email('Please enter a valid email address.'),
  role: z.nativeEnum(Role)
});

export const ZCreateAppointmentRequest = z.object({
  appointmentType: z.string().min(2, 'Appointment type must be specified.'),
  description: z.string().min(10, 'Description must be at least 10 characters long.')
});

export const ZScheduleAppointment = z.object({
  scheduledTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid scheduled time format. Must be an ISO date string.'
  }),
  roomNumber: z.string().optional(),
  providerName: z.string().min(2, 'Provider name must be specified.')
});

export const ZInfoRequest = z.object({
  message: z.string().min(5, 'Message must be at least 5 characters long.')
});

export const ZDeclineRequest = z.object({
  reason: z.string().min(5, 'Reason must be at least 5 characters long.')
});

export const ZRescheduleRequest = z.object({
  requestedTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid requested time format. Must be an ISO date string.'
  }),
  reason: z.string().min(5, 'Reason must be at least 5 characters long.')
});

export const ZResolveReschedule = z.object({
  approve: z.boolean({ required_error: 'Approve status is required.' })
});
