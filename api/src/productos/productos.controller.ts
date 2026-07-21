import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ProductosService } from './productos.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Rol } from '../auth/roles.enum';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Controller('productos')
export class ProductosController {
  constructor(private readonly productos: ProductosService) {}

  // Lectura: cualquier usuario autenticado (admin, jefe, ayudante)
  @Get()
  list(
    @Query('search') search?: string,
    @Query('categoria') categoria?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.productos.list({
      search,
      categoria,
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
    });
  }

  @Get('buscar')
  buscar(@Query('codigo') codigo: string) {
    return this.productos.buscar(codigo);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productos.findOne(id);
  }

  // Crear / editar: administrador y jefe de bodega
  @Roles(Rol.ADMIN, Rol.JEFE)
  @Post()
  create(@Body() dto: CreateProductoDto) {
    return this.productos.create(dto);
  }

  @Roles(Rol.ADMIN, Rol.JEFE)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductoDto) {
    return this.productos.update(id, dto);
  }

  // Borrar / restaurar: solo administrador
  @Roles(Rol.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productos.softDelete(id);
  }

  @Roles(Rol.ADMIN)
  @Post(':id/restaurar')
  restore(@Param('id') id: string) {
    return this.productos.restore(id);
  }
}
