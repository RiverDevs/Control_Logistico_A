import { IsUUID, IsString, IsOptional, IsInt, Min, Matches, IsEnum, IsArray, IsBoolean } from 'class-validator';
import { PrioridadRl } from './create-solicitud.dto';

export class EscanearRlDto {
  @Matches(/^\d{15}$/, { message: 'El código RL debe tener 15 dígitos numéricos' })
  codigo_rl: string;

  @IsOptional() @IsUUID() sucursal_origen_id?: string;
  @IsOptional() @IsUUID() sucursal_destino_id?: string;
  @IsOptional() @IsEnum(PrioridadRl) prioridad?: PrioridadRl;
}

export class EscanearProductoDto {
  @IsUUID() solicitud_id: string;
  @IsString() codigo: string;                 // código de barra (o SKU)
  @IsOptional() @IsInt() @Min(1) cantidad?: number;
  @IsOptional() @IsString() numero_serie?: string;
}

export class ConfirmarDto {
  @IsUUID() solicitud_id: string;
  @IsOptional() @IsBoolean() envio_directo?: boolean;
}

export class CambiarSerieDto {
  @IsUUID() linea_id: string;
  @IsArray() @IsString({ each: true }) series_solicitadas: string[];
}
