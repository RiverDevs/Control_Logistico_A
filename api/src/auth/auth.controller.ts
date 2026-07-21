import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { CambiarPasswordDto } from './dto/cambiar-password.dto';
import { SupabaseAuthGuard } from './supabase-auth.guard';
import { CurrentUser, UsuarioActual } from './current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @UseGuards(SupabaseAuthGuard)
  @Get('me')
  me(@CurrentUser() user: UsuarioActual) {
    return user;
  }

  /** Cambio de contraseña propio — disponible para todos los roles autenticados. */
  @UseGuards(SupabaseAuthGuard)
  @Post('cambiar-password')
  cambiarPassword(@Body() dto: CambiarPasswordDto, @CurrentUser() user: UsuarioActual) {
    return this.auth.cambiarPassword(user.id, dto.password_actual, dto.password_nueva);
  }
}
