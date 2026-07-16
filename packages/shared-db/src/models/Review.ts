import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../connection.js';

export class Review extends Model {
  declare id: string;
  declare appointmentRequestId: string;
  declare reviewerName: string;
  declare findings: string;
  declare score: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Review.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    appointmentRequestId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    reviewerName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    findings: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    score: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Review',
    tableName: 'reviews',
  }
);
