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
  name: string;
  @IsNumber()
  @Min(0)
  price: number;
  @IsString()
  @IsNotEmpty()
  currency: string;
  @IsOptional()
  @IsIn(['MONTHLY', 'YEARLY'])
  billingCycle?: 'MONTHLY' | 'YEARLY';
  @IsOptional()
  @IsDateString()
  nextBillingDate?: string;
}
