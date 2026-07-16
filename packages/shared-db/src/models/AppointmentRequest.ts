import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../connection.js';
import { RequestStatus, Priority } from 'shared-common';
import { RequestDocument } from './RequestDocument.js';
import { Appointment } from './Appointment.js';
import { Review } from './Review.js';
import { Message } from './Message.js';

export class AppointmentRequest extends Model {
  declare id: string;
  declare patientId: string;
  declare appointmentType: string;
  declare description: string;
  declare status: RequestStatus;
  declare suggestedPriority: Priority | null;
  declare consolidatedSummary: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;

  // Associated models
  declare documents?: RequestDocument[];
  declare appointment?: Appointment;
  declare reviews?: Review[];
  declare messages?: Message[];
}

AppointmentRequest.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    patientId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    appointmentType: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(
        RequestStatus.SUBMITTED,
        RequestStatus.UNDER_REVIEW,
        RequestStatus.SCHEDULED,
        RequestStatus.DECLINED,
        RequestStatus.INFO_REQUESTED
      ),
      defaultValue: RequestStatus.SUBMITTED,
      allowNull: false,
    },
    suggestedPriority: {
      type: DataTypes.ENUM(Priority.ROUTINE, Priority.SOON, Priority.URGENT),
      allowNull: true,
    },
    consolidatedSummary: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'AppointmentRequest',
    tableName: 'appointment_requests',
  }
);
