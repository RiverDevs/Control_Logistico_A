import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { RecepcionService } from './recepcion.service';
import { RecepcionDto } from './dto/recepcion.dto';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';
import { CurrentUser, UsuarioActual } from '../auth/current-user.decorator';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE)
@Controller('recepcion')
export class RecepcionController {
  constructor(private readonly recepcion: RecepcionService) {}
  @Post()
  recibir(@Body() dto: RecepcionDto, @CurrentUser() user: UsuarioActual) { return this.recepcion.recibir(dto, user); }
  @Get('recientes')
  recientes() { return this.recepcion.recientes(); }
}
