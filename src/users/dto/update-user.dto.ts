import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @Length(3, 3)
  @ApiPropertyOptional({ example: 'EUR' })
  baseCurrency?: string;
  @IsOptional()
  @ApiPropertyOptional({ example: 'FREE' })
  @IsIn(['FREE', 'PRO'])
  plan?: 'FREE' | 'PRO';
}
