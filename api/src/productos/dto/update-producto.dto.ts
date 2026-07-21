import {
  IsString, IsOptional, IsNumber, IsBoolean, IsUUID, IsEnum, IsInt, Min,
} from 'class-validator';
import { UnidadMedida, EstadoProducto } from './create-producto.dto';

export class UpdateProductoDto {
  @IsOptional() @IsString() sku?: string;
  @IsOptional() @IsString() nombre?: string;
  @IsOptional() @IsString() codigo_barra?: string;
  @IsOptional() @IsString() codigo_sap?: string;
  @IsOptional() @IsString() descripcion?: string;
  @IsOptional() @IsUUID() categoria_id?: string;
  @IsOptional() @IsUUID() proveedor_id?: string;
  @IsOptional() @IsEnum(UnidadMedida) unidad_medida?: UnidadMedida;
  @IsOptional() @IsNumber() @Min(0) precio_venta_clp?: number;
  @IsOptional() @IsNumber() @Min(0) costo_clp?: number;
  @IsOptional() @IsBoolean() requiere_serie?: boolean;
  @IsOptional() @IsInt() @Min(0) stock_minimo?: number;
  @IsOptional() @IsInt() @Min(0) punto_reorden?: number;
  @IsOptional() @IsEnum(EstadoProducto) estado?: EstadoProducto;
}
