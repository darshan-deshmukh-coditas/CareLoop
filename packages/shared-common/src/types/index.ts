export enum Role {
  PATIENT = 'patient',
  COORDINATOR = 'coordinator',
  ADMIN = 'admin'
}

export enum RequestStatus {
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  SCHEDULED = 'scheduled',
  DECLINED = 'declined',
  INFO_REQUESTED = 'info_requested'
}

export enum Priority {
  ROUTINE = 'routine',
  SOON = 'soon',
  URGENT = 'urgent'
}

export interface UserContext {
  id: string;
  role: Role;
  email?: string;
}
