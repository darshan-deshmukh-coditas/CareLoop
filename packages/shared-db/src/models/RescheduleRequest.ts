import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../connection.js';

export class RescheduleRequest extends Model {
  declare id: string;
  declare appointmentId: string;
  declare requestedTime: Date;
  declare reason: string;
  declare status: 'pending' | 'approved' | 'rejected';
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

RescheduleRequest.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    appointmentId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    requestedTime: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      defaultValue: 'pending',
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'RescheduleRequest',
    tableName: 'reschedule_requests',
  }
);
