import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditoriaService } from './auditoria.service';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly auditoria: AuditoriaService) {}
  @Get()
  list(@Query('tabla') tabla?: string, @Query('accion') accion?: string, @Query('limit') limit = '150') {
    return this.auditoria.list({ tabla, accion, limit: parseInt(limit, 10) || 150 });
  }
}
