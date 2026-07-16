import { User } from './models/User.js';
import { ProfileDocument } from './models/ProfileDocument.js';
import { AppointmentRequest } from './models/AppointmentRequest.js';
import { RequestDocument } from './models/RequestDocument.js';
import { Review } from './models/Review.js';
import { Appointment } from './models/Appointment.js';
import { RescheduleRequest } from './models/RescheduleRequest.js';
import { Message } from './models/Message.js';
import { Notification } from './models/Notification.js';

export function setupAssociations() {
  // User <-> ProfileDocument
  User.hasMany(ProfileDocument, { foreignKey: 'userId', as: 'profileDocuments' });
  ProfileDocument.belongsTo(User, { foreignKey: 'userId', as: 'user' });

  // User <-> AppointmentRequest
  User.hasMany(AppointmentRequest, { foreignKey: 'patientId', as: 'appointmentRequests' });
  AppointmentRequest.belongsTo(User, { foreignKey: 'patientId', as: 'patient' });

  // AppointmentRequest <-> RequestDocument
  AppointmentRequest.hasMany(RequestDocument, { foreignKey: 'appointmentRequestId', as: 'documents' });
  RequestDocument.belongsTo(AppointmentRequest, { foreignKey: 'appointmentRequestId', as: 'appointmentRequest' });

  // AppointmentRequest <-> Review
  AppointmentRequest.hasMany(Review, { foreignKey: 'appointmentRequestId', as: 'reviews' });
  Review.belongsTo(AppointmentRequest, { foreignKey: 'appointmentRequestId', as: 'appointmentRequest' });

  // AppointmentRequest <-> Appointment
  AppointmentRequest.hasOne(Appointment, { foreignKey: 'appointmentRequestId', as: 'appointment' });
  Appointment.belongsTo(AppointmentRequest, { foreignKey: 'appointmentRequestId', as: 'appointmentRequest' });

  // Appointment <-> RescheduleRequest
  Appointment.hasMany(RescheduleRequest, { foreignKey: 'appointmentId', as: 'rescheduleRequests' });
  RescheduleRequest.belongsTo(Appointment, { foreignKey: 'appointmentId', as: 'appointment' });

  // AppointmentRequest <-> Message
  AppointmentRequest.hasMany(Message, { foreignKey: 'appointmentRequestId', as: 'messages' });
  Message.belongsTo(AppointmentRequest, { foreignKey: 'appointmentRequestId', as: 'appointmentRequest' });
  Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });

  // User <-> Notification
  User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
  Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });
}
