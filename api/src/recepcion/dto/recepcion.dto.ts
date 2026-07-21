import { IsString, IsOptional, IsUUID, IsInt, Min, IsArray } from 'class-validator';

export class RecepcionDto {
  @IsString() codigo: string;              // SKU o código de barra
  @IsOptional() @IsUUID() bodega_id?: string;
  @IsOptional() @IsInt() @Min(1) cantidad?: number;       // productos sin serie
  @IsOptional() @IsArray() @IsString({ each: true }) series?: string[];  // productos con serie
  @IsOptional() @IsString() ubicacion?: string;
}
