import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SupabaseModule } from './supabase/supabase.module';
import { HealthController } from './health/health.controller';
import { AuthModule } from './auth/auth.module';
import { ProductosModule } from './productos/productos.module';
import { SolicitudesModule } from './solicitudes/solicitudes.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { PapeleraModule } from './papelera/papelera.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { UnidadesModule } from './unidades/unidades.module';
import { RecepcionModule } from './recepcion/recepcion.module';
import { ReservasModule } from './reservas/reservas.module';
import { AsistenteModule } from './asistente/asistente.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SupabaseModule,
    AuthModule,
    ProductosModule,
    SolicitudesModule,
    DashboardModule,
    AuditoriaModule,
    PapeleraModule,
    UsuariosModule,
    UnidadesModule,
    RecepcionModule,
    ReservasModule,
    AsistenteModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
