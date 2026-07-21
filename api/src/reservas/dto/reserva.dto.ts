import { IsString, IsOptional, IsUUID, IsDateString, IsNotEmpty } from 'class-validator';

export class CrearReservaDto {
  @IsUUID() producto_id!: string;
  @IsString() @IsNotEmpty() numero_serie!: string;
  @IsOptional() @IsUUID() sucursal_id?: string;
  @IsOptional() @IsString() sucursal_texto?: string;
  @IsString() @IsNotEmpty() vendedora!: string;
  @IsOptional() @IsDateString() fecha_limite?: string;
  @IsOptional() @IsString() nota?: string;
}

export class AsignarRlDto {
  @IsUUID() solicitud_id!: string;
}
