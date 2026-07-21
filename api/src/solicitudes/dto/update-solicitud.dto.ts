import { IsOptional, IsEnum, IsString, IsUUID, IsDateString } from 'class-validator';
import { PrioridadRl } from './create-solicitud.dto';

export enum EstadoRl {
  pendiente = 'pendiente', en_picking = 'en_picking', preparado = 'preparado',
  despachado = 'despachado', entregado = 'entregado', cerrado = 'cerrado', anulado = 'anulado',
}

export class UpdateSolicitudDto {
  @IsOptional() @IsEnum(EstadoRl) estado?: EstadoRl;
  @IsOptional() @IsEnum(PrioridadRl) prioridad?: PrioridadRl;
  @IsOptional() @IsString() transportista?: string;
  @IsOptional() @IsString() guia_despacho?: string;
  @IsOptional() @IsString() tracking?: string;
  @IsOptional() @IsString() motivo?: string;
  @IsOptional() @IsString() observaciones?: string;
  @IsOptional() @IsUUID() responsable_bodega_id?: string;
  @IsOptional() @IsDateString() fecha_comprometida?: string;
  @IsOptional() @IsDateString() fecha_despacho?: string;
  @IsOptional() @IsDateString() fecha_entrega?: string;
}
