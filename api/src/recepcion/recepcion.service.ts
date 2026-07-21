import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { RecepcionDto } from './dto/recepcion.dto';
import { UsuarioActual } from '../auth/current-user.decorator';

@Injectable()
export class RecepcionService {
  constructor(private readonly supabase: SupabaseService) {}
  private db() { return this.supabase.admin(); }
  private now() { return new Date().toISOString(); }

  private async bodegaDefault(bodegaId?: string) {
    if (bodegaId) return bodegaId;
    const { data } = await this.db().from('bodegas').select('id').eq('codigo', 'BOD-SCL').limit(1).maybeSingle();
    return data?.id ?? null;
  }

  async recibir(dto: RecepcionDto, user: UsuarioActual) {
    const codigo = dto.codigo.trim();
    const { data: prod } = await this.db().from('productos')
      .select('id, sku, nombre, requiere_serie').or(`codigo_barra.eq.${codigo},sku.eq.${codigo}`)
      .is('deleted_at', null).limit(1).maybeSingle();
    if (!prod) throw new NotFoundException(`Producto no encontrado: ${codigo}`);

    const bodegaId = await this.bodegaDefault(dto.bodega_id);
    if (!bodegaId) throw new BadRequestException('No se encontró la bodega');

    let cantidad: number;
    if (prod.requiere_serie) {
      const series = [...new Set((dto.series ?? []).map((s) => s.trim()).filter(Boolean))];
      if (!series.length) throw new BadRequestException('Ingresa al menos un número de serie');
      const { data: dup } = await this.db().from('unidades')
        .select('numero_serie').eq('producto_id', prod.id).in('numero_serie', series);
      if (dup && dup.length) throw new BadRequestException(`Series ya registradas para este producto: ${dup.map((d) => d.numero_serie).join(', ')}`);
      const { error } = await this.db().from('unidades')
        .insert(series.map((s) => ({ producto_id: prod.id, bodega_id: bodegaId, numero_serie: s, estado: 'disponible' })));
      if (error) throw new BadRequestException(error.message);
      cantidad = series.length;
    } else {
      cantidad = dto.cantidad ?? 0;
      if (cantidad < 1) throw new BadRequestException('Ingresa una cantidad válida');
    }

    // Sumar al inventario
    const { data: inv } = await this.db().from('inventario')
      .select('id, cantidad').eq('producto_id', prod.id).eq('bodega_id', bodegaId).maybeSingle();
    let saldo: number;
    if (inv) {
      saldo = Number(inv.cantidad) + cantidad;
      const patch: Record<string, unknown> = { cantidad: saldo, updated_at: this.now() };
      if (dto.ubicacion) patch.ubicacion_fisica = dto.ubicacion;
      await this.db().from('inventario').update(patch).eq('id', inv.id);
    } else {
      saldo = cantidad;
      await this.db().from('inventario').insert({ producto_id: prod.id, bodega_id: bodegaId, cantidad, ubicacion_fisica: dto.ubicacion ?? null });
    }

    await this.db().from('movimientos_inventario').insert({
      producto_id: prod.id, bodega_id: bodegaId, tipo: 'ingreso', cantidad, saldo, usuario_id: user?.id ?? null,
    });
    await this.db().from('auditoria').insert({
      tabla: 'inventario', registro_id: prod.id, accion: 'update', usuario_id: user?.id ?? null,
      valores_anteriores: null, valores_nuevos: { recepcion: prod.sku, cantidad, saldo },
    });
    return { mensaje: `Recepción registrada: +${cantidad} de ${prod.sku}`, sku: prod.sku, nombre: prod.nombre, cantidad, saldo };
  }

  async recientes() {
    const { data } = await this.db().from('movimientos_inventario')
      .select('cantidad, saldo, created_at, producto:productos(sku, nombre)')
      .eq('tipo', 'ingreso').order('created_at', { ascending: false }).limit(20);
    return { data: data ?? [] };
  }
}
