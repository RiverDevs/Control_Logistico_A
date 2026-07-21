import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { SolicitudesService } from './solicitudes.service';
import { EscanearRlDto, EscanearProductoDto, ConfirmarDto } from './dto/pistoleo.dto';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';
import { CurrentUser, UsuarioActual } from '../auth/current-user.decorator';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE, Rol.BODEGUERO)
@Controller('pistoleo')
export class PistoleoController {
  constructor(private readonly solicitudes: SolicitudesService) {}

  // Crear/abrir RL por escaneo: NO el bodeguero (las genera ventas y las activa el jefe).
  @Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE)
  @Post('escanear-rl')
  escanearRl(@Body() dto: EscanearRlDto, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.escanearRl(dto, user);
  }

  // Picking: lo hacen también los bodegueros.
  @Post('escanear-producto')
  escanearProducto(@Body() dto: EscanearProductoDto, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.escanearProducto(dto, user);
  }

  @Post('confirmar')
  confirmar(@Body() dto: ConfirmarDto, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.confirmar(dto, user);
  }
}
