import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db';
import { UpdateUserDto } from './dto/update-user.dto';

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
  async update(id: number, dto: UpdateUserDto) {
    const existingUser = await db.orm.public.User.where({ id }).first();
    if (!existingUser) {
      throw new NotFoundException(`User with id: ${id} not found`);
    }
    const updatedUser = await db.orm.public.User.where({ id }).update({
      ...(dto.baseCurrency !== undefined && { baseCurrency: dto.baseCurrency }),
      ...(dto.plan !== undefined && { plan: dto.plan }),
    });
    if (!updatedUser) {
      throw new NotFoundException(`User with id: ${id} not found`);
    }
    const { passwordHash, ...safeUser } = updatedUser;
    return safeUser;
  }
}
