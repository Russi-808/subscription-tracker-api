import { Injectable } from '@nestjs/common';
import { db } from '../prisma/db';
@Injectable()
export class UsersService {
  async findByEmail(email: string) {
    const users = await db.orm.public.User.where({ email }).all();
    return users[0] ?? null;
  }
  async findById(id: number) {
    const users = await db.orm.public.User.where({ id }).all();
    return users[0] ?? null;
  }
  async create(data: { email: string; passwordHash: string }) {
    return db.orm.public.User.create({
      email: data.email,
      passwordHash: data.passwordHash,
    });
  }
}
