import { Controller, Post, Get, Body, Query, UseGuards } from '@nestjs/common';
import { AsistenteService } from './asistente.service';
import { PreguntaDto } from './dto/pregunta.dto';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';
import { CurrentUser, UsuarioActual } from '../auth/current-user.decorator';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Controller('asistente')
export class AsistenteController {
  constructor(private readonly asistente: AsistenteService) {}

  @Post()
  preguntar(@Body() dto: PreguntaDto, @CurrentUser() user: UsuarioActual) {
    return this.asistente.preguntar(dto.mensaje, dto.historial ?? [], user?.id ?? '', user?.rol ?? '');
  }

  /** Historial propio del usuario. */
  @Get('historial')
  historial(
    @CurrentUser() user: UsuarioActual,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.asistente.historial(user?.id ?? '', desde, hasta);
  }

  /** Trazabilidad de todas las consultas — exclusiva del gerente. */
  @Roles(Rol.ADMIN)
  @Get('auditoria')
  auditoria(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('usuario_id') usuarioId?: string,
    @Query('rol') rol?: string,
  ) {
    return this.asistente.auditoria(desde, hasta, usuarioId, rol);
  }
}
