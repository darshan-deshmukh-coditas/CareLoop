import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../connection.js';

export class ProfileDocument extends Model {
  declare id: string;
  declare userId: string;
  declare fileName: string;
  declare fileUrl: string;
  declare fileType: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

ProfileDocument.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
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
    modelName: 'ProfileDocument',
    tableName: 'profile_documents',
  }
);
