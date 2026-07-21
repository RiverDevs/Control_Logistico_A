import { Module } from '@nestjs/common';
import { SolicitudesService } from './solicitudes.service';
import { SolicitudesController } from './solicitudes.controller';
import { PistoleoController } from './pistoleo.controller';

@Module({
  controllers: [SolicitudesController, PistoleoController],
  providers: [SolicitudesService],
})
export class SolicitudesModule {}
