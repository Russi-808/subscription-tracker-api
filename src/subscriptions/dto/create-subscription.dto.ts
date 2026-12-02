import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateSubscriptionDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'Netflix' })
  name: string;
  @IsNumber()
  @Min(0)
  @ApiProperty({ example: 19.99 })
  price: number;
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'USD' })
  currency: string;
  @IsOptional()
  @IsIn(['MONTHLY', 'YEARLY'])
  @ApiPropertyOptional({ example: 'MONTHLY' })
  billingCycle?: 'MONTHLY' | 'YEARLY';
  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ example: '2026-12-03' })
  nextBillingDate?: string;
}
