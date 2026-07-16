import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../connection.js';
import { RescheduleRequest } from './RescheduleRequest.js';

export class Appointment extends Model {
  declare id: string;
  declare appointmentRequestId: string;
  declare scheduledTime: Date;
  declare roomNumber: string | null;
  declare providerName: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;

  // Associated models
  declare rescheduleRequests?: RescheduleRequest[];
}

Appointment.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    appointmentRequestId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },
    scheduledTime: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    roomNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    providerName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'Appointment',
    tableName: 'appointments',
  }
);
