import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { PapeleraService } from './papelera.service';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';
import { CurrentUser, UsuarioActual } from '../auth/current-user.decorator';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('papelera')
export class PapeleraController {
  constructor(private readonly papelera: PapeleraService) {}
  @Get()
  listar() { return this.papelera.listar(); }
  @Post('restaurar')
  restaurar(@Body() body: { tabla: string; id: string }, @CurrentUser() user: UsuarioActual) {
    return this.papelera.restaurar(body.tabla, body.id, user);
  }
}
