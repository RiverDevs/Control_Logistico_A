import { IsArray, IsOptional, IsNumber, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class BultoDto {
  @IsOptional() @IsNumber() @Min(0) peso_kg?: number;
  @IsOptional() @IsNumber() @Min(0) largo_cm?: number;
  @IsOptional() @IsNumber() @Min(0) ancho_cm?: number;
  @IsOptional() @IsNumber() @Min(0) alto_cm?: number;
}

export class GuardarBultosDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => BultoDto)
  bultos: BultoDto[];
}
