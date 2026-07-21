import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ReservasService } from './reservas.service';
import { CrearReservaDto, AsignarRlDto } from './dto/reserva.dto';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';
import { CurrentUser, UsuarioActual } from '../auth/current-user.decorator';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE)
@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservas: ReservasService) {}

  @Get()
  list() { return this.reservas.list(); }

  @Get('sucursales')
  sucursales() { return this.reservas.sucursales(); }

  @Get('rls-abiertas')
  rlsAbiertas() { return this.reservas.rlsAbiertas(); }

  @Post()
  crear(@Body() dto: CrearReservaDto, @CurrentUser() user: UsuarioActual) { return this.reservas.crear(dto, user); }

  @Post(':id/desactivar')
  desactivar(@Param('id') id: string, @CurrentUser() user: UsuarioActual) { return this.reservas.desactivar(id, user); }

  @Post(':id/reactivar')
  reactivar(@Param('id') id: string, @CurrentUser() user: UsuarioActual) { return this.reservas.reactivar(id, user); }

  @Post(':id/asignar')
  asignar(@Param('id') id: string, @Body() dto: AsignarRlDto, @CurrentUser() user: UsuarioActual) { return this.reservas.asignarRl(id, dto.solicitud_id, user); }
}
