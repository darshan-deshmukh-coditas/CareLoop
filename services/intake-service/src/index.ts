import 'dotenv/config';
import { Redis } from 'ioredis';
import { initDatabase } from 'shared-db';
import { RequestStatus, Priority, Logger } from 'shared-common';
import intakeRepo from './intake.repo.js';
import { runRealReviews } from './intake.service.js';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const logger = new Logger('intake');

const redisSub = new Redis(REDIS_URL);
const redisPub = new Redis(REDIS_URL);

redisSub.on('error', (err: any) => logger.error('Redis Subscriber Error in Intake-Service', err));
redisPub.on('error', (err: any) => logger.error('Redis Publisher Error in Intake-Service', err));

async function processIntake(appointmentRequestId: string) {
  try {
    logger.info(`Processing intake for appointment request: ${appointmentRequestId}`);

    const request = await intakeRepo.findRequestWithDocs(appointmentRequestId);
    if (!request) {
      logger.error(`Request not found: ${appointmentRequestId}`);
      return;
    }

    request.status = RequestStatus.UNDER_REVIEW;
    await request.save();

    await redisPub.publish('appointment.events', JSON.stringify({
      type: 'appointment.updated',
      payload: { appointmentRequestId: request.id, patientId: request.patientId }
    }));

    let reviews: any;

    try {
      reviews = await runRealReviews(request.appointmentType, request.description, request.documents || []);
    } catch (aiErr: any) {
      logger.error('AI API call failed:', aiErr);
      const errorFindings = `AI Review failed: ${aiErr.message || 'API limit exceeded or unavailable'}`;
      reviews = {
        summary: { findings: errorFindings, score: null },
        completeness: { findings: errorFindings, score: 'incomplete' },
        priority: { findings: errorFindings, score: Priority.ROUTINE },
        consistency: { findings: errorFindings, score: 'inconsistent' }
      };
    }

    for (const [reviewerName, result] of Object.entries(reviews)) {
      const res = result as { findings: string; score: string | null };
      await intakeRepo.createReview({
        appointmentRequestId: request.id,
        reviewerName,
        findings: res.findings,
        score: res.score
      });
    }

    const priorityScore = reviews.priority.score as Priority;

    const consolidatedSummary = `
### Intelligent Intake Review Summary
${reviews.summary.findings}

---
### Reviewer Details
* **Triage Priority:** ${reviews.priority.findings}
* **Documentation Completeness:** ${reviews.completeness.findings}
* **Symptom Consistency:** ${reviews.consistency.findings}
    `.trim();

    const finalPriority = Object.values(Priority).includes(priorityScore) ? priorityScore : Priority.ROUTINE;
    await intakeRepo.saveConsolidatedResult(request.id, consolidatedSummary, finalPriority);

    logger.info(`Intake completed for ${request.id}. Priority: ${finalPriority}`);

    await redisPub.publish('appointment.intake.completed', JSON.stringify({
      appointmentRequestId: request.id,
      patientId: request.patientId,
      suggestedPriority: finalPriority
    }));

    await redisPub.publish('appointment.events', JSON.stringify({
      type: 'appointment.updated',
      payload: { appointmentRequestId: request.id, patientId: request.patientId }
    }));

  } catch (err) {
    logger.error(`Error during intake processing of ${appointmentRequestId}:`, err);
  }
}

async function run() {
  await initDatabase();
  await redisSub.subscribe('appointment.submitted');
  logger.info('Intake service listening on channel "appointment.submitted"...');

  redisSub.on('message', async (channel, message) => {
    if (channel === 'appointment.submitted') {
      try {
        const { appointmentRequestId } = JSON.parse(message);
        await processIntake(appointmentRequestId);
      } catch (err) {
        logger.error('Error handling subscription message:', err);
      }
    }
  });
}

run().catch(err => {
  logger.error('Intake service failed to start:', err);
  process.exit(1);
});
