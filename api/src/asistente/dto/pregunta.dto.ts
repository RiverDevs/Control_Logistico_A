import { IsString, IsNotEmpty, IsOptional, IsArray, ValidateNested, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class MensajeDto {
  @IsString() rol!: string;              // 'user' | 'assistant'
  @IsString() @MaxLength(4000) texto!: string;
}

export class PreguntaDto {
  @IsString() @IsNotEmpty() @MaxLength(1000) mensaje!: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => MensajeDto)
  historial?: MensajeDto[];
}
