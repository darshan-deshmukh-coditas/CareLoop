import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../connection.js';

export class RequestDocument extends Model {
  declare id: string;
  declare appointmentRequestId: string;
  declare fileName: string;
  declare fileUrl: string;
  declare fileType: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

RequestDocument.init(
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
    fileName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    fileUrl: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    fileType: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'RequestDocument',
    tableName: 'request_documents',
  }
);
