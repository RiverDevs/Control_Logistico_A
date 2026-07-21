import { Module } from '@nestjs/common';
import { PapeleraService } from './papelera.service';
import { PapeleraController } from './papelera.controller';
@Module({ controllers: [PapeleraController], providers: [PapeleraService] })
export class PapeleraModule {}
