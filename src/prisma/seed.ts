import * as bcrypt from 'bcrypt';
import 'dotenv/config';
import { db } from '../prisma/db';

async function main() {
  const email = 'test4@example.com';
  const passwordHash = await bcrypt.hash('password123', 10);

  const existingUser = await db.orm.public.User.where({ email }).first();

  if (existingUser) {
    console.log('User exists:', existingUser.email);
    return;
  }

  const user = await db.orm.public.User.create({
    email,
    passwordHash,
    baseCurrency: 'USD',
    plan: 'FREE',
  });

  console.log('Successfully created test user:', user);
}

main().catch((e) => {
  console.error('Error occurred while seeding the database:', e);
  process.exit(1);
});
