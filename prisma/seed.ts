import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main(): Promise<void> {
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const userPasswordHash = await bcrypt.hash('User123!', 10);

  await prisma.user.upsert({
    where: { email: 'admin@eventhub.com' },
    update: {
      name: 'EventHub Admin',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
    create: {
      name: 'EventHub Admin',
      email: 'admin@eventhub.com',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@eventhub.com' },
    update: {
      name: 'Alex Rivera',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
    create: {
      name: 'Alex Rivera',
      email: 'user@eventhub.com',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  const events = [
    {
      eventCode: 'EVT-CON-201',
      name: 'Midnight Horizon Live Tour',
      venue: 'Red Rocks Amphitheatre, Morrison',
      category: 'Concert',
      dateTime: daysFromNow(12, 20),
      ticketPrice: 89,
      seatsAvailable: 240,
    },
    {
      eventCode: 'EVT-TEC-202',
      name: 'Distributed Systems Summit 2027',
      venue: 'Moscone Center West, San Francisco',
      category: 'Conference',
      dateTime: daysFromNow(18, 9),
      ticketPrice: 295,
      seatsAvailable: 420,
    },
    {
      eventCode: 'EVT-SPT-203',
      name: 'Metro Finals Championship Night',
      venue: 'Chase Center, San Francisco',
      category: 'Sports',
      dateTime: daysFromNow(25, 19),
      ticketPrice: 135,
      seatsAvailable: 4,
    },
    {
      eventCode: 'EVT-THT-204',
      name: 'The Glass Conservatory',
      venue: 'Curran Theatre, San Francisco',
      category: 'Theater',
      dateTime: daysFromNow(31, 19),
      ticketPrice: 110,
      seatsAvailable: 0,
    },
    {
      eventCode: 'EVT-WRK-205',
      name: 'Modern TypeScript Architecture Lab',
      venue: 'Foundry Loft, Seattle',
      category: 'Workshop',
      dateTime: daysFromNow(9, 10),
      ticketPrice: 65,
      seatsAvailable: 32,
    },
    {
      eventCode: 'EVT-CON-206',
      name: 'Symphony Orchestra Winter Gala',
      venue: 'Davies Symphony Hall, San Francisco',
      category: 'Concert',
      dateTime: daysFromNow(42, 20),
      ticketPrice: 145,
      seatsAvailable: 115,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime,
        ticketPrice: event.ticketPrice,
        seatsAvailable: event.seatsAvailable,
      },
      create: event,
    });
  }

  console.log('Seed completed: 2 demo accounts and 6 upcoming events ready.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
