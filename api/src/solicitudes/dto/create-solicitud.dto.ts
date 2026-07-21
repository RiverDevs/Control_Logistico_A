import {
  IsString, Matches, IsOptional, IsUUID, IsEnum, IsDateString, IsInt, Min, IsArray, ValidateNested, ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum PrioridadRl { normal = 'normal', alta = 'alta', urgente = 'urgente' }

export class ItemSolicitudDto {
  @IsString() codigo: string;           // SKU o código de barra
  @IsInt() @Min(1) cantidad: number;    // cantidad solicitada
  @IsOptional() @IsString() serie?: string;   // serie solicitada (si el producto la requiere)
}

export class CreateSolicitudDto {
  @Matches(/^\d{15}$/, { message: 'El código RL debe tener 15 dígitos numéricos' })
  codigo_rl: string;

  @IsOptional() @IsUUID() sucursal_origen_id?: string;
  @IsOptional() @IsUUID() sucursal_destino_id?: string;
  @IsOptional() @IsUUID() cliente_id?: string;
  @IsOptional() @IsEnum(PrioridadRl) prioridad?: PrioridadRl;
  @IsOptional() @IsDateString() fecha_comprometida?: string;
  @IsOptional() @IsString() observaciones?: string;
  @IsOptional() @IsString() motivo?: string;
  @IsOptional() @IsString() nota_bodega?: string;

  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ItemSolicitudDto)
  items: ItemSolicitudDto[];
}
