import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @Length(3, 3)
  @ApiPropertyOptional({ example: 'EUR' })
  baseCurrency?: string;
}
