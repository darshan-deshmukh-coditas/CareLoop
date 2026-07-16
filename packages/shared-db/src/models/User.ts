import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../connection.js';
import { Role } from 'shared-common';

export class User extends Model {
  declare id: string;
  declare email: string;
  declare name: string;
  declare role: Role;
  declare profilePicture: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM(Role.PATIENT, Role.COORDINATOR, Role.ADMIN),
      allowNull: false,
    },
    profilePicture: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
  }
);
