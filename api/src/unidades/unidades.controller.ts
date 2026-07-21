import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { UnidadesService } from './unidades.service';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles(Rol.ADMIN, Rol.JEFE, Rol.AYUDANTE, Rol.BODEGUERO)
@Controller('unidades')
export class UnidadesController {
  constructor(private readonly unidades: UnidadesService) {}
  @Get('disponibles')
  disponibles(@Query('producto_id') productoId: string) { return this.unidades.disponibles(productoId); }
  @Get('buscar')
  buscar(@Query('serie') serie: string) { return this.unidades.buscar(serie); }
  @Get()
  porProducto(@Query('producto_id') productoId: string) { return this.unidades.porProducto(productoId); }
}
