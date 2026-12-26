import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  @Get('me')
  async getMe(@CurrentUser() currentUser: { userId: number; email: string }) {
    const user = await this.usersService.findById(currentUser.userId);

    if (!user) {
      throw new NotFoundException(
        `User with id: ${currentUser.userId} not found`,
      );
    }
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }
  @Patch('me')
  async updateMe(
    @CurrentUser() currentUser: { userId: number; email: string },
    @Body() dto: UpdateUserDto,
  ) {
    const updatedUser = await this.usersService.update(currentUser.userId, dto);
    return updatedUser;
  }
}
