import { sequelize } from './connection.js';
import { setupAssociations } from './associations.js';
import pkg from 'pg';
const { Client } = pkg;

import { User } from './models/User.js';
import { ProfileDocument } from './models/ProfileDocument.js';
import { AppointmentRequest } from './models/AppointmentRequest.js';
import { RequestDocument } from './models/RequestDocument.js';
import { Review } from './models/Review.js';
import { Appointment } from './models/Appointment.js';
import { RescheduleRequest } from './models/RescheduleRequest.js';
import { Message } from './models/Message.js';
import { Notification } from './models/Notification.js';
import { Otp } from './models/Otp.js';

// Setup relationships immediately
setupAssociations();

export {
  sequelize,
  User,
  ProfileDocument,
  AppointmentRequest,
  RequestDocument,
  Review,
  Appointment,
  RescheduleRequest,
  Message,
  Notification,
  Otp,
};

export async function initDatabase(force = false) {
  const dbName = process.env.DB_NAME || 'careloop_db';
  const dbUser = process.env.DB_USER || 'postgres';
  const dbPassword = process.env.DB_PASSWORD || 'root';
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = parseInt(process.env.DB_PORT || '5432', 10);

  // Connect to the default 'postgres' database to check/create target database
  const client = new Client({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    database: 'postgres',
  });

  try {
    await client.connect();
    const res = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (res.rowCount === 0) {
      console.log(`Database "${dbName}" does not exist. Creating...`);
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database "${dbName}" created successfully.`);
    }
  } catch (err) {
    console.error('Error verifying/creating database:', err);
  } finally {
    await client.end();
  }

  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
    await sequelize.sync({ force });
    console.log('Database models synchronized successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    throw error;
  }
}
