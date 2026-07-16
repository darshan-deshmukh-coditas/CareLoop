import { 
  User, 
  AppointmentRequest, 
  RequestDocument, 
  Review, 
  Appointment, 
  RescheduleRequest, 
  Message 
} from 'shared-db';
import { Priority } from 'shared-common';

const createRequest = (data: { patientId: string; appointmentType: string; description: string; status: string }) =>
  AppointmentRequest.create(data);

const createDocument = (data: { appointmentRequestId: string; fileName: string; fileUrl: string; fileType: string }) =>
  RequestDocument.create(data);

const findPatientRequests = (patientId: string) =>
  AppointmentRequest.findAll({
    where: { patientId },
    include: [
      { model: RequestDocument, as: 'documents' },
      { model: Appointment, as: 'appointment', include: [{ model: RescheduleRequest, as: 'rescheduleRequests' }] },
      { model: Message, as: 'messages' },
      { model: Review, as: 'reviews' }
    ],
    order: [['createdAt', 'DESC']]
  });

const findStaffRequests = () =>
  AppointmentRequest.findAll({
    include: [
      { model: User, as: 'patient', attributes: ['id', 'name', 'email', 'profilePicture'] },
      { model: RequestDocument, as: 'documents' },
      { model: Appointment, as: 'appointment', include: [{ model: RescheduleRequest, as: 'rescheduleRequests' }] },
      { model: Message, as: 'messages' },
      { model: Review, as: 'reviews' }
    ],
    order: [
      [
        AppointmentRequest.sequelize!.literal(
          `CASE "suggestedPriority" 
            WHEN '${Priority.URGENT}' THEN 1 
            WHEN '${Priority.SOON}' THEN 2 
            WHEN '${Priority.ROUTINE}' THEN 3 
            ELSE 4 
          END`
        ),
        'ASC'
      ],
      ['createdAt', 'DESC']
    ]
  });

const findRequestWithRelations = (id: string) =>
  AppointmentRequest.findByPk(id, {
    include: [
      { model: User, as: 'patient', attributes: ['id', 'name', 'email', 'profilePicture'] },
      { model: RequestDocument, as: 'documents' },
      { model: Appointment, as: 'appointment', include: [{ model: RescheduleRequest, as: 'rescheduleRequests' }] },
      { model: Message, as: 'messages', include: [{ model: User, as: 'sender', attributes: ['name', 'role'] }] },
      { model: Review, as: 'reviews' }
    ]
  });

const findRequestById = (id: string) => AppointmentRequest.findByPk(id);

const findRequestWithAppt = (id: string) =>
  AppointmentRequest.findByPk(id, {
    include: [{ model: Appointment, as: 'appointment' }]
  });

const findRequestWithApptAndReschedules = (id: string) =>
  AppointmentRequest.findByPk(id, {
    include: [
      {
        model: Appointment,
        as: 'appointment',
        include: [{ model: RescheduleRequest, as: 'rescheduleRequests' }]
      }
    ]
  });

const createAppointment = (data: { appointmentRequestId: string; scheduledTime: Date; roomNumber: string | null; providerName: string }) =>
  Appointment.create(data);

const findPendingReschedules = (appointmentId: string) =>
  RescheduleRequest.findAll({
    where: { appointmentId, status: 'pending' }
  });

const createRescheduleRequest = (data: { appointmentId: string; requestedTime: Date; reason: string; status: string }) =>
  RescheduleRequest.create(data);

const createMessage = (data: { appointmentRequestId: string; senderId: string; content: string; type: string }) =>
  Message.create(data);

export default {
  createRequest,
  createDocument,
  findPatientRequests,
  findStaffRequests,
  findRequestWithRelations,
  findRequestById,
  findRequestWithAppt,
  findRequestWithApptAndReschedules,
  createAppointment,
  findPendingReschedules,
  createRescheduleRequest,
  createMessage
};
