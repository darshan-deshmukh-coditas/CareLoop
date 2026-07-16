export const AppointmentResponse = {
  FORBIDDEN: {
    statusCode: 403,
    message: "Forbidden."
  },
  ACCESS_DENIED: {
    statusCode: 403,
    message: "Access denied."
  },
  NOT_FOUND: {
    statusCode: 404,
    message: "Appointment request not found."
  },
  APPOINTMENT_NOT_FOUND: {
    statusCode: 404,
    message: "Scheduled appointment not found."
  },
  PENDING_RESCHEDULE_NOT_FOUND: {
    statusCode: 404,
    message: "No pending reschedule requests found."
  }
};
