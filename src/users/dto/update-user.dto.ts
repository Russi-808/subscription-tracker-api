import { IsIn, IsOptional, IsString, Length } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @Length(3, 3)
  baseCurrency?: string;
  @IsOptional()
  @IsIn(['FREE', 'PRO'])
  plan?: 'FREE' | 'PRO';
}
