import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../connection.js';

export class Message extends Model {
  declare id: string;
  declare appointmentRequestId: string;
  declare senderId: string;
  declare content: string;
  declare type: 'user_message' | 'info_request';
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Message.init(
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
    senderId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM('user_message', 'info_request'),
      defaultValue: 'user_message',
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'Message',
    tableName: 'messages',
  }
);
