import { IsString, IsEmail, MinLength, IsEnum, IsOptional, IsBoolean } from 'class-validator';

export enum RolValue {
  administrador = 'administrador', jefe_bodega = 'jefe_bodega',
  ayudante_bodega = 'ayudante_bodega', bodeguero = 'bodeguero',
}

export class CrearUsuarioDto {
  @IsString() nombre: string;
  @IsEmail() email: string;
  @IsOptional() @IsString() @MinLength(6) password?: string;
  @IsEnum(RolValue) rol: RolValue;
}

export class ActualizarUsuarioDto {
  @IsOptional() @IsString() nombre?: string;
  @IsOptional() @IsEnum(RolValue) rol?: RolValue;
  @IsOptional() @IsBoolean() activo?: boolean;
}
