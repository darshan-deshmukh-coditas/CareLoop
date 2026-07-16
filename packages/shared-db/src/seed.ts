import { initDatabase, User } from './index.js';
import { Role } from 'shared-common';

async function seed() {
  console.log('Synchronizing database models...');
  await initDatabase(true); // force=true will drop and recreate tables

  console.log('Seeding initial users...');

  const users = [
    {
      email: 'admin@careloop.com',
      name: 'System Admin',
      role: Role.ADMIN,
    },
    {
      email: 'coordinator@careloop.com',
      name: 'Care Coordinator',
      role: Role.COORDINATOR,
    },
    {
      email: 'patient@careloop.com',
      name: 'John Doe',
      role: Role.PATIENT,
    },
  ];

  for (const userData of users) {
    const user = await User.create(userData);
    console.log(`Created user: ${user.name} (${user.role}) - ${user.email} [ID: ${user.id}]`);
  }

  console.log('Database seeding finished successfully!');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Error during seeding:', err);
    process.exit(1);
  });
