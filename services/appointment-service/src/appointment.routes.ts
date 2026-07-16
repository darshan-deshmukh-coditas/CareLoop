import {
  factoryRouter,
  Route,
  body,
  Role,
  ZCreateAppointmentRequest,
  ZScheduleAppointment,
  ZInfoRequest,
  ZDeclineRequest,
  ZRescheduleRequest,
  ZResolveReschedule
} from 'shared-common';
import appointmentService from './appointment.service.js';

const router = factoryRouter();

// POST /api/appointments/request
router.post('/request', [Role.PATIENT], body(ZCreateAppointmentRequest), async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await appointmentService.createRequest(userId, req.body);
    res.status(201).json({
      success: true,
      message: 'Appointment request submitted successfully.',
      data: result
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/appointments
router.get('/', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const userRole = req.headers['x-user-role'] as Role;
    const result = await appointmentService.getRequests(userId, userRole);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// GET /api/appointments/:id
router.get('/:id', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const userRole = req.headers['x-user-role'] as Role;
    const result = await appointmentService.getRequestDetails(req.params.id, userId, userRole);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments/:id/schedule
router.post('/:id/schedule', [Role.COORDINATOR, Role.ADMIN], body(ZScheduleAppointment), async (req, res, next) => {
  try {
    const result = await appointmentService.scheduleAppointment(req.params.id, req.body);
    res.json({ success: true, message: 'Appointment scheduled successfully.', data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments/:id/info-request
router.post('/:id/info-request', [Role.COORDINATOR, Role.ADMIN], body(ZInfoRequest), async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await appointmentService.requestInfo(req.params.id, userId, req.body);
    res.json({ success: true, message: 'Information requested from patient.', data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments/:id/decline
router.post('/:id/decline', [Role.COORDINATOR, Role.ADMIN], body(ZDeclineRequest), async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await appointmentService.declineRequest(req.params.id, userId, req.body);
    res.json({ success: true, message: 'Request declined.', data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments/:id/reschedule
router.post('/:id/reschedule', [Role.PATIENT], body(ZRescheduleRequest), async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await appointmentService.requestReschedule(req.params.id, userId, req.body);
    res.status(201).json({ success: true, message: 'Reschedule request submitted successfully.', data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments/:id/resolve-reschedule
router.post('/:id/resolve-reschedule', [Role.COORDINATOR, Role.ADMIN], body(ZResolveReschedule), async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await appointmentService.resolveReschedule(req.params.id, userId, req.body);
    res.json({ success: true, message: `Reschedule request ${req.body.approve ? 'approved' : 'rejected'}.`, data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments/:id/messages
router.post('/:id/messages', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const userRole = req.headers['x-user-role'] as Role;
    const { content } = req.body;
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Message content cannot be empty.' });
    }
    const result = await appointmentService.sendMessage(req.params.id, userId, userRole, req.body);
    res.status(201).json({ success: true, message: 'Message sent.', data: result });
  } catch (err) {
    next(err);
  }
});

export default new Route('/api/appointments', router.newRouter);
