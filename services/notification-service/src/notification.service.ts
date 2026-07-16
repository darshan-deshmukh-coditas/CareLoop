import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { User, Notification } from 'shared-db';
import { Role, Logger } from 'shared-common';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Redis } from 'ioredis';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const AWS_SES_SENDER = process.env.AWS_SES_SENDER || 'noreply@careloop.com';

const logger = new Logger('notification');
const redisPub = new Redis(REDIS_URL);
redisPub.on('error', (err: any) => logger.error('Redis Publisher Error in Notification-Service', err));

// Set up local logs path
const logDir = path.join(__dirname, '../../../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}
const logFile = path.join(logDir, 'notifications.log');

// Setup SES Client if credentials are not placeholders
const isRealAws = AWS_ACCESS_KEY_ID && 
                  AWS_ACCESS_KEY_ID !== 'your_aws_access_key_id' && 
                  AWS_SECRET_ACCESS_KEY && 
                  AWS_SECRET_ACCESS_KEY !== 'your_aws_secret_access_key';

let sesClient: SESClient | null = null;
if (isRealAws) {
  sesClient = new SESClient({
    region: AWS_REGION,
    credentials: {
      accessKeyId: AWS_ACCESS_KEY_ID!,
      secretAccessKey: AWS_SECRET_ACCESS_KEY!
    }
  });
  logger.info('AWS SES Email Integration active.');
} else {
  logger.info('AWS Credentials missing/placeholder. Falling back to local disk and console email logging.');
}

export async function sendEmail(to: string, subject: string, htmlContent: string) {
  const textContent = htmlContent.replace(/<[^>]*>/g, ''); // strip HTML tags for text fallback

  if (sesClient) {
    try {
      const command = new SendEmailCommand({
        Source: AWS_SES_SENDER,
        Destination: { ToAddresses: [to] },
        Message: {
          Subject: { Data: subject },
          Body: {
            Html: { Data: htmlContent },
            Text: { Data: textContent }
          }
        }
      });
      await sesClient.send(command);
      logger.info(`SES: Email successfully sent to ${to} (Subject: "${subject}")`);
      return;
    } catch (err) {
      logger.error(`SES send failed to ${to}, using local log fallback:`, err);
    }
  }

  const timestamp = new Date().toISOString();
  const logMessage = `
========================================
[${timestamp}] EMAIL DISPATCH OUTBOX
TO: ${to}
SUBJECT: ${subject}
BODY (HTML):
${htmlContent}
========================================
\n`;

  fs.appendFileSync(logFile, logMessage);
  logger.info(`\n📧 [EMAIL FALLBACK LOGGED] Sent to: ${to} | Subject: ${subject}`);
}

export async function recordNotification(userId: string, title: string, message: string) {
  try {
    const notif = await Notification.create({
      userId,
      title,
      message,
      isRead: false
    });

    await redisPub.publish('notification.created', JSON.stringify({
      type: 'notification.created',
      payload: notif
    }));
  } catch (err) {
    logger.error(`Failed to record database notification for user ${userId}:`, err);
  }
}

async function notifyAllCoordinators(title: string, message: string) {
  const coordinators = await User.findAll({ where: { role: Role.COORDINATOR } });
  for (const c of coordinators) {
    await recordNotification(c.id, title, message);
    await sendEmail(c.email, title, `<p>${message}</p>`);
  }
}

export async function handleNotificationEvent(channel: string, message: string) {
  try {
    const data = JSON.parse(message);
    const { type, payload } = data;

    logger.info(`Notification service handling event [${channel}] type [${type}]`);

    if (channel === 'notification.events') {
      if (type === 'otp.sent') {
        const { email, code } = payload;
        const html = `
          <div style="font-family: sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
            <h2>CareLoop Login Code</h2>
            <p>Your one-time login verification code is:</p>
            <p style="font-size: 32px; font-weight: bold; color: #6366f1; letter-spacing: 4px;">${code}</p>
            <p>This code will expire in 5 minutes. If you did not request this code, please ignore this email.</p>
          </div>
        `;
        await sendEmail(email, 'Your CareLoop Login Code', html);
      } 
      
      else if (type === 'user.invited') {
        const { email, name, role } = payload;
        const html = `
          <div style="font-family: sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
            <h2>Welcome to CareLoop!</h2>
            <p>Hi ${name},</p>
            <p>An administrator has created a <strong>${role}</strong> account for you on the CareLoop Platform.</p>
            <p>To access your account, navigate to the CareLoop login page and sign in using your email address: <strong>${email}</strong>.</p>
            <p>You will receive a one-time passcode to log in instantly without passwords.</p>
          </div>
        `;
        await sendEmail(email, 'Welcome to CareLoop - Invitation to Join', html);
      }
    } 
    
    else if (channel === 'appointment.events') {
      switch (type) {
        case 'appointment.submitted': {
          const { appointmentRequestId, patientId } = payload;
          const patient = await User.findByPk(patientId);
          if (patient) {
            const html = `
              <div style="font-family: sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
                <h3>Appointment Request Submitted</h3>
                <p>Hi ${patient.name},</p>
                <p>Your appointment request has been successfully submitted. Our Intelligent Intake Panel is currently analyzing your request and documents.</p>
                <p>We will notify you the moment the review is complete and forwarded to our scheduling coordinators.</p>
              </div>
            `;
            await sendEmail(patient.email, 'CareLoop Request Submitted', html);
            await recordNotification(patient.id, 'Request Submitted', 'Your appointment request has been successfully submitted and is under intelligent intake review.');
          }

          await notifyAllCoordinators(
            'New Appointment Request Submitted',
            `A new appointment request has been submitted and is currently being processed by the intake panel.`
          );
          break;
        }

        case 'appointment.scheduled': {
          const { appointmentRequestId, patientId, scheduledTime, providerName, roomNumber } = payload;
          const patient = await User.findByPk(patientId);
          if (patient) {
            const dateStr = new Date(scheduledTime).toLocaleString();
            const html = `
              <div style="font-family: sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
                <h3>Appointment Confirmed!</h3>
                <p>Hi ${patient.name},</p>
                <p>Your appointment has been successfully scheduled and confirmed:</p>
                <ul>
                  <li><strong>Date/Time:</strong> ${dateStr}</li>
                  <li><strong>Provider:</strong> ${providerName}</li>
                  <li><strong>Room:</strong> ${roomNumber || 'TBD'}</li>
                </ul>
                <p>Please log in to your portal if you need to request a reschedule.</p>
              </div>
            `;
            await sendEmail(patient.email, 'CareLoop Appointment Scheduled', html);
            await recordNotification(patient.id, 'Appointment Confirmed', `Your appointment is scheduled for ${dateStr} with ${providerName} in Room ${roomNumber || 'TBD'}.`);
          }
          break;
        }

        case 'appointment.info_requested': {
          const { appointmentRequestId, patientId, message } = payload;
          const patient = await User.findByPk(patientId);
          if (patient) {
            const html = `
              <div style="font-family: sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
                <h3>Action Required: Additional Information Requested</h3>
                <p>Hi ${patient.name},</p>
                <p>A Care Coordinator has reviewed your appointment request and requires more details or documents:</p>
                <blockquote style="background: #f9f9f9; border-left: 5px solid #ccc; padding: 10px; margin: 15px 0;">
                  "${message}"
                </blockquote>
                <p>Please log in to your portal and send a message response or upload missing files to resolve this request.</p>
              </div>
            `;
            await sendEmail(patient.email, 'CareLoop Action Required: More Information Needed', html);
            await recordNotification(patient.id, 'Information Required', `A coordinator has requested additional details: "${message}". Please visit your dashboard to reply.`);
          }
          break;
        }

        case 'appointment.declined': {
          const { appointmentRequestId, patientId, reason } = payload;
          const patient = await User.findByPk(patientId);
          if (patient) {
            const html = `
              <div style="font-family: sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
                <h3>Appointment Request Declined</h3>
                <p>Hi ${patient.name},</p>
                <p>Thank you for submitting your request. Unfortunately, we were unable to schedule your appointment at this time:</p>
                <blockquote style="background: #f9f9f9; border-left: 5px solid #ef4444; padding: 10px; margin: 15px 0;">
                  "${reason}"
                </blockquote>
                <p>If you have questions, please reach out to the clinic directly.</p>
              </div>
            `;
            await sendEmail(patient.email, 'CareLoop Request Update', html);
            await recordNotification(patient.id, 'Request Update: Declined', `Your appointment request has been declined. Reason: "${reason}".`);
          }
          break;
        }

        case 'reschedule.requested': {
          const { appointmentRequestId, patientId, requestedTime, reason } = payload;
          const patient = await User.findByPk(patientId);
          const patientName = patient ? patient.name : 'A patient';
          const dateStr = new Date(requestedTime).toLocaleString();

          await notifyAllCoordinators(
            'Reschedule Request Received',
            `${patientName} has requested to reschedule their appointment to ${dateStr}. Reason: "${reason}".`
          );
          break;
        }

        case 'reschedule.resolved': {
          const { appointmentRequestId, patientId, approve } = payload;
          const patient = await User.findByPk(patientId);
          if (patient) {
            const html = `
              <div style="font-family: sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
                <h3>Reschedule Request Resolved</h3>
                <p>Hi ${patient.name},</p>
                <p>Your request to reschedule your appointment has been <strong>${approve ? 'APPROVED' : 'DECLINED'}</strong> by a care coordinator.</p>
                <p>Please log in to the portal to view your updated appointment details.</p>
              </div>
            `;
            await sendEmail(patient.email, `Reschedule Request: ${approve ? 'Approved' : 'Declined'}`, html);
            await recordNotification(patient.id, `Reschedule ${approve ? 'Approved' : 'Declined'}`, `Your request to reschedule has been ${approve ? 'approved and updated' : 'declined'}.`);
          }
          break;
        }

        case 'message.created': {
          break;
        }
      }
    }
  } catch (err) {
    logger.error('Error handling subscription message in Notification-Service:', err);
  }
}
