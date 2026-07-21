import {
  Controller, Get, Post, Patch, Put, Delete, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { SolicitudesService } from './solicitudes.service';
import { CreateSolicitudDto } from './dto/create-solicitud.dto';
import { UpdateSolicitudDto } from './dto/update-solicitud.dto';
import { CambiarSerieDto } from './dto/pistoleo.dto';
import { GuardarBultosDto } from './dto/bultos.dto';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';
import { CurrentUser, UsuarioActual } from '../auth/current-user.decorator';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Controller('solicitudes')
export class SolicitudesController {
  constructor(private readonly solicitudes: SolicitudesService) {}

  @Get()
  list(
    @Query('estado') estado?: string,
    @Query('area') area?: string,
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.solicitudes.list({
      estado, area, search,
      page: parseInt(page, 10) || 1, limit: parseInt(limit, 10) || 20,
    });
  }

  // Panel de control de envíos (ciclo completo) — solo administrador.
  // Debe ir ANTES de :id para que 'control' no se interprete como un id.
  @Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE)
  @Get('control')
  control(@Query('limit') limit = '200') {
    return this.solicitudes.control(parseInt(limit, 10) || 200);
  }

  @Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE, Rol.BODEGUERO)
  @Get('cola-pickeo')
  colaPickeo() {
    return this.solicitudes.colaPickeo();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.solicitudes.findOne(id);
  }

  @Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE)
  @Post()
  create(@Body() dto: CreateSolicitudDto, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.create(dto, user);
  }

  @Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE)
  @Post(':id/activar')
  activar(@Param('id') id: string, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.activar(id, user);
  }

  @Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE)
  @Post(':id/despachar')
  despachar(@Param('id') id: string, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.despachar(id, user);
  }

  @Roles(Rol.ADMIN, Rol.JEFE)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSolicitudDto, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.update(id, dto, user);
  }

  @Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE)
  @Patch(':id/serie')
  cambiarSerie(@Param('id') id: string, @Body() dto: CambiarSerieDto, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.cambiarSerieSolicitada(id, dto.linea_id, dto.series_solicitadas, user);
  }

  @Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE, Rol.BODEGUERO)
  @Put(':id/bultos')
  guardarBultos(@Param('id') id: string, @Body() dto: GuardarBultosDto, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.guardarBultos(id, dto.bultos, user);
  }

  @Roles(Rol.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: UsuarioActual) {
    return this.solicitudes.softDelete(id, user);
  }
}
