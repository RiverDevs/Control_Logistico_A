import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class CambiarPasswordDto {
  @IsString() @IsNotEmpty({ message: 'Debes ingresar tu contraseña actual' })
  password_actual!: string;

  @IsString() @MinLength(8, { message: 'La nueva contraseña debe tener al menos 8 caracteres' })
  password_nueva!: string;
}
