import {
  AppointmentRequest,
  RequestDocument,
  Review
} from 'shared-db';
import { RequestStatus, Priority } from 'shared-common';

const findRequestWithDocs = (id: string) =>
  AppointmentRequest.findByPk(id, {
    include: [{ model: RequestDocument, as: 'documents' }]
  });

const createReview = (data: { appointmentRequestId: string; reviewerName: string; findings: string; score: string | null }) =>
  Review.create(data);

const saveConsolidatedResult = async (id: string, consolidatedSummary: string, suggestedPriority: Priority) => {
  const request = await AppointmentRequest.findByPk(id);
  if (request) {
    request.consolidatedSummary = consolidatedSummary;
    request.suggestedPriority = suggestedPriority;
    request.status = RequestStatus.SUBMITTED;
    await request.save();
  }
};

export default {
  findRequestWithDocs,
  createReview,
  saveConsolidatedResult
};
