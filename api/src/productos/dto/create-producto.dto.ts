import {
  IsString, IsOptional, IsNumber, IsBoolean, IsUUID, IsEnum, IsInt, Min,
} from 'class-validator';

export enum UnidadMedida {
  unidad = 'unidad', caja = 'caja', litro = 'litro', kg = 'kg', par = 'par', metro = 'metro',
}
export enum EstadoProducto { activo = 'activo', descontinuado = 'descontinuado' }

export class CreateProductoDto {
  @IsString() sku: string;
  @IsString() nombre: string;

  @IsOptional() @IsString() codigo_barra?: string;
  @IsOptional() @IsString() codigo_sap?: string;
  @IsOptional() @IsString() descripcion?: string;
  @IsOptional() @IsUUID() categoria_id?: string;
  @IsOptional() @IsUUID() proveedor_id?: string;
  @IsOptional() @IsEnum(UnidadMedida) unidad_medida?: UnidadMedida;

  @IsNumber() @Min(0) precio_venta_clp: number;
  @IsNumber() @Min(0) costo_clp: number;

  @IsOptional() @IsBoolean() requiere_serie?: boolean;
  @IsOptional() @IsInt() @Min(0) stock_minimo?: number;
  @IsOptional() @IsInt() @Min(0) punto_reorden?: number;
  @IsOptional() @IsEnum(EstadoProducto) estado?: EstadoProducto;
}
