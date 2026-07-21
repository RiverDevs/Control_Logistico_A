import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  resumen() {
    return this.dashboard.resumen();
  }

  @Get('hoy')
  hoy() {
    return this.dashboard.hoy();
  }
}
