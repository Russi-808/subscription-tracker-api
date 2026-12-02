import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { SubscriptionLimitGuard } from './guards/subscription-limit.guard';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('Subscriptions')
@ApiBearerAuth()
@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get()
  findAll(@CurrentUser() user: { userId: number }) {
    return this.subscriptionsService.findAll(user.userId);
  }
  @Get('summary')
  getSummary(@CurrentUser() user: { userId: number }) {
    return this.subscriptionsService.getSummary(user.userId);
  }

  @Post()
  @UseGuards(SubscriptionLimitGuard)
  create(
    @CurrentUser() user: { userId: number },
    @Body() createSubscriptionDto: CreateSubscriptionDto,
  ) {
    return this.subscriptionsService.create(createSubscriptionDto, user.userId);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { userId: number },
  ) {
    return this.subscriptionsService.remove(id, user.userId);
  }
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateSubscriptionDto: UpdateSubscriptionDto,
    @CurrentUser() user: { userId: number },
  ) {
    return this.subscriptionsService.update(
      id,
      user.userId,
      updateSubscriptionDto,
    );
  }
}
